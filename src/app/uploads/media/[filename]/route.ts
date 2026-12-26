import { realpath, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { resolveMediaPath } from "@/features/media/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const types: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
  avif: "image/avif", svg: "image/svg+xml", bmp: "image/bmp", tif: "image/tiff", tiff: "image/tiff",
  ico: "image/x-icon", heic: "image/heic", heif: "image/heif", pdf: "application/pdf",
  mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime",
  ogv: "video/ogg", avi: "video/x-msvideo", mkv: "video/x-matroska"
};
export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  if (!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(filename)) return new Response(null, { status: 404 });
  const type = types[filename.split(".").pop()!.toLowerCase()];
  if (!type) return new Response(null, { status: 404 });
  try {
    const file = resolveMediaPath("/uploads/media/" + filename);
    if (await realpath(file) !== file) return new Response(null, { status: 404 });
    const { size } = await stat(file);
    const headers: Record<string, string> = {
      "Content-Type": type, "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes"
    };
    const range = request.headers.get("range");
    let start = 0, end = size - 1, status = 200;
    if (range) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(range);
      if (!match) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), end) : end;
      if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      status = 206; headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
    }
    headers["Content-Length"] = String(end - start + 1);
    const stream = Readable.toWeb(createReadStream(file, { start, end }));
    return new Response(stream as ReadableStream<Uint8Array>, { status, headers });
  } catch { return new Response(null, { status: 404 }); }
}
