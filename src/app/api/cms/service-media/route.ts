import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const runtime = "nodejs";
const maxBytes = 12 * 1024 * 1024;
const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to upload service images." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can upload service images." }, { status: 403 });
    const form = await request.formData();
    const image = form.get("image");
    if (!(image instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    const extension = extensions[image.type];
    if (!extension || image.size < 1 || image.size > maxBytes) return NextResponse.json({ error: "Use a JPEG, PNG, or WebP image smaller than 12 MB." }, { status: 413 });
    const filename = `${randomUUID()}.${extension}`;
    const uploadDirectory = path.join(process.cwd(), "public", "uploads", "services");
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(uploadDirectory, filename), new Uint8Array(await image.arrayBuffer()), { flag: "wx" });
    return NextResponse.json({ url: `/uploads/services/${filename}` }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cms/service-media] Could not upload image:", error);
    return NextResponse.json({ error: "Could not save the image in public/uploads/services." }, { status: 503 });
  }
}
