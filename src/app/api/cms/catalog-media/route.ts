import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const runtime = "nodejs";
const folders = new Set(["tools", "blogs", "case-studies", "service-areas"]);
const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to upload this image." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can upload CMS images." }, { status: 403 });
    const form = await request.formData(); const image = form.get("image"); const kind = form.get("kind");
    if (!(image instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    if (typeof kind !== "string" || !folders.has(kind)) return NextResponse.json({ error: "Unknown image folder." }, { status: 400 });
    const extension = extensions[image.type];
    if (!extension || image.size < 1 || image.size > 12 * 1024 * 1024) return NextResponse.json({ error: "Use a JPEG, PNG, or WebP image smaller than 12 MB." }, { status: 413 });
    const filename = `${randomUUID()}.${extension}`; const directory = path.join(process.cwd(), "public", "uploads", kind);
    await mkdir(directory, { recursive: true }); await writeFile(path.join(directory, filename), new Uint8Array(await image.arrayBuffer()), { flag: "wx" });
    return NextResponse.json({ url: `/uploads/${kind}/${filename}` }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) { console.error("[cms/catalog-media] upload failed", error); return NextResponse.json({ error: "Could not save the image." }, { status: 503 }); }
}
