import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";
import { putWorkScreenshot } from "@/lib/storage/backblaze-b2";

export const runtime = "nodejs";
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const extensionForType: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return extensionCorsJson(request, { error: "Your sign-in session has expired." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_IMAGE_BYTES + 64 * 1024) return extensionCorsJson(request, { error: "The screenshot is too large to upload." }, { status: 413 });

    const form = await request.formData();
    const screenshotId = String(form.get("screenshotId") ?? "");
    const projectId = String(form.get("projectId") ?? "");
    const workSessionId = String(form.get("workSessionId") ?? "");
    const capturedAt = new Date(String(form.get("capturedAt") ?? ""));
    const image = form.get("image");
    if (!UUID.test(screenshotId) || !UUID.test(projectId) || !UUID.test(workSessionId) || Number.isNaN(capturedAt.getTime()) || capturedAt.getTime() > Date.now() + 2 * 60 * 1000 || !(image instanceof File)) {
      return extensionCorsJson(request, { error: "The screenshot details are incomplete or invalid." }, { status: 400 });
    }
    const extension = extensionForType[image.type];
    if (!extension || image.size < 1 || image.size > MAX_IMAGE_BYTES) {
      return extensionCorsJson(request, { error: "Use a JPEG, PNG, or WebP screenshot smaller than 12 MB." }, { status: 413 });
    }

    const prisma = getPrismaClient();
    const session = await prisma.workSession.findFirst({
      where: { id: workSessionId, projectId, userId: user.id, startedAt: { lte: capturedAt }, OR: [{ endedAt: null }, { endedAt: { gte: capturedAt } }] },
      select: { id: true },
    });
    if (!session) return extensionCorsJson(request, { error: "This screenshot does not match your active project work session." }, { status: 403 });

    const existing = await prisma.workScreenshot.findUnique({ where: { id: screenshotId }, select: { id: true, workSessionId: true } });
    if (existing) {
      if (existing.workSessionId !== session.id) return extensionCorsJson(request, { error: "This screenshot ID is already in use." }, { status: 409 });
      return extensionCorsJson(request, { screenshotId, synced: true }, { headers: { "Cache-Control": "no-store" } });
    }

    const storageKey = `${projectId}/${user.id}/${screenshotId}.${extension}`;
    await putWorkScreenshot(storageKey, new Uint8Array(await image.arrayBuffer()), image.type);
    await prisma.workScreenshot.create({
      data: { id: screenshotId, workSessionId: session.id, capturedAt, storageProvider: "BACKBLAZE_B2", storageKey, mimeType: image.type, fileSizeBytes: image.size },
      select: { id: true },
    });
    return extensionCorsJson(request, { screenshotId, synced: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[work-diary/screenshots] Could not save screenshot:", error);
    return extensionCorsJson(request, { error: error instanceof Error && error.message.includes("Backblaze B2 is not configured") ? error.message : "Could not save the screenshot to work diary." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
