import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const runtime = "nodejs";
export async function POST(request: Request) {
  if ((await getAuthenticatedUser(request))?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  try {
    const image = (await request.formData()).get("image");
    if (!(image instanceof File) || !["image/png", "image/jpeg", "image/webp"].includes(image.type) || image.size < 1 || image.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Choose a PNG, JPEG or WebP image up to 5 MB." }, { status: 400 });
    }
    const buffer = await sharp(Buffer.from(await image.arrayBuffer()), { limitInputPixels: 25000000 }).webp().toBuffer();
    const filename = randomUUID() + ".webp";
    const directory = path.join(process.cwd(), "public", "uploads", "site");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, filename), buffer, { flag: "wx" });
    return NextResponse.json({ url: "/uploads/site/" + filename }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not process or save this image." }, { status: 400 });
  }
}
