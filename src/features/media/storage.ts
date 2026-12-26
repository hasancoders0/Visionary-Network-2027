import { readdir, stat, realpath, readFile, writeFile, unlink, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sanitizeHtml from "sanitize-html";
import { fileTypeFromBuffer } from "file-type";
import { getPrismaClient } from "@/lib/database/prisma";
import { mediaKind, type MediaItem } from "@/features/media/types";

const root = path.resolve(process.cwd(), "public");
const protectedPath = (url: string) => !url.slice(1).includes("/") || url.startsWith("/assets/");
const encode = (segments: string[]) => "/" + segments.map(encodeURIComponent).join("/");
export function resolveMediaPath(url: string) {
  if (!url.startsWith("/") || url.startsWith("//") || url.includes("\\")) throw new Error("Invalid media path.");
  const segments = url.slice(1).split("/").map(decodeURIComponent);
  if (segments.some(s => !s || s === "." || s === ".." || /[\\/\0]/.test(s))) throw new Error("Invalid media path.");
  if (encode(segments) !== url) throw new Error("Invalid media path.");
  const absolute = path.resolve(root, ...segments);
  if (!absolute.startsWith(root + path.sep) || !mediaKind(segments.at(-1)!)) throw new Error("Invalid media path.");
  return absolute;
}
async function safeFile(url: string) {
  const absolute = resolveMediaPath(url);
  const actual = await realpath(absolute);
  if (!actual.startsWith(root + path.sep) || actual !== absolute) throw new Error("Invalid media path.");
  return absolute;
}
export async function listMedia(): Promise<MediaItem[]> {
  const db = getPrismaClient();
  const [rows, services, products, tools, blogs, cases, areas] = await Promise.all([
    db.mediaAsset.findMany(),
    db.service.findMany({ select: { thumbnailUrl: true, thumbnailAlt: true } }),
    db.product.findMany({ select: { thumbnailUrl: true, thumbnailAlt: true } }),
    db.tool.findMany({ select: { thumbnailUrl: true, thumbnailAlt: true } }),
    db.blogPost.findMany({ select: { thumbnailUrl: true, thumbnailAlt: true } }),
    db.caseStudy.findMany({ select: { thumbnailUrl: true, thumbnailAlt: true } }),
    db.serviceArea.findMany({ select: { thumbnailUrl: true, thumbnailAlt: true } })
  ]);
  const existing = [...services, ...products, ...tools, ...blogs, ...cases, ...areas];
  const inherited = new Map(existing.filter(item => item.thumbnailUrl && item.thumbnailAlt).map(item => [item.thumbnailUrl!, item.thumbnailAlt!]));
  const alts = new Map(rows.map(row => [row.path, row.alt]));
  const result: MediaItem[] = [];
  async function walk(dir: string, segments: string[]) {
    const entries = await readdir(dir, { withFileTypes: true });
    await Promise.all(entries.map(async entry => {
      if (entry.name.startsWith(".") || entry.isSymbolicLink()) return;
      const next = [...segments, entry.name], absolute = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(absolute, next);
      const kind = mediaKind(entry.name);
      if (!entry.isFile() || !kind) return;
      const info = await stat(absolute), url = encode(next);
      result.push({ url, name: entry.name, kind, size: info.size, alt: alts.get(url) ?? inherited.get(url) ?? inherited.get(decodeURIComponent(url)) ?? "", protected: protectedPath(url), modified: info.mtime.toISOString() });
    }));
  }
  await walk(root, []);
  return result.sort((a,b) => b.modified.localeCompare(a.modified) || a.name.localeCompare(b.name));
}
const svgTags = ["svg","g","path","rect","circle","ellipse","line","polyline","polygon","defs","linearGradient","radialGradient","stop","clipPath","mask","title","desc","text","tspan"];
const svgAttrs = ["xmlns","viewBox","width","height","x","y","x1","x2","y1","y2","cx","cy","r","rx","ry","d","points","fill","fill-opacity","stroke","stroke-width","stroke-linecap","stroke-linejoin","stroke-opacity","opacity","transform","id","offset","stop-color","stop-opacity","gradientUnits","gradientTransform","clip-path","clipPathUnits","mask","font-size","font-family","font-weight","text-anchor"];
function cleanSvg(buffer: Buffer) {
  const raw = buffer.toString("utf8");
  if (/<!DOCTYPE|<!ENTITY/i.test(raw) || !/<svg[\s>]/i.test(raw)) throw new Error("Invalid SVG.");
  const clean = sanitizeHtml(raw, {
    allowedTags: svgTags, allowedAttributes: { "*": svgAttrs },
    parser: { lowerCaseTags: false, lowerCaseAttributeNames: false },
    transformTags: { "*": (tagName, attribs) => ({ tagName, attribs: Object.fromEntries(Object.entries(attribs).filter(([k,v]) => (k === "xmlns" && v === "http://www.w3.org/2000/svg") || (!/[<>]|(?:javascript|data|https?):/i.test(v) && !/url\s*\((?!#[\w-]+\))/i.test(v)))) }) }
  });
  if (!/^\s*<svg[\s>]/.test(clean)) throw new Error("Invalid SVG.");
  return Buffer.from(clean);
}
export async function uploadMedia(file: File) {
  const kind = mediaKind(file.name);
  if (!kind || file.size < 1 || file.size > 50 * 1024 * 1024) throw new Error("Choose an image, PDF or video up to 50 MB.");
  const ext = file.name.split(".").pop()!.toLowerCase();
  let buffer = Buffer.from(await file.arrayBuffer());
  if (ext === "svg") buffer = cleanSvg(buffer);
  else {
    const detected = await fileTypeFromBuffer(buffer);
    const aliases: Record<string, string[]> = { jpg: ["jpg"], jpeg: ["jpg"], tif: ["tif"], tiff: ["tif"], mov: ["mov", "mp4"], m4v: ["m4v", "mp4"], heif: ["heif","heic"], heic: ["heic","heif"], ico: ["ico"], mkv: ["mkv","webm"] };
    if (!detected || !(aliases[ext] ?? [ext]).includes(detected.ext)) throw new Error("File contents do not match the extension.");
  }
  const stem = path.basename(file.name, path.extname(file.name)).normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "media";
  const filename = stem + "-" + randomUUID().slice(0, 12) + "." + ext;
  const directory = path.join(root, "uploads", "media");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), buffer, { flag: "wx" });
  return "/uploads/media/" + filename;
}
export async function saveAlt(url: string, alt: string) {
  await safeFile(url);
  const db = getPrismaClient();
  const where = { thumbnailUrl: { in: [...new Set([url, decodeURIComponent(url)])] } };
  await db.$transaction([
    db.mediaAsset.upsert({ where: { path: url }, create: { path: url, alt }, update: { alt } }),
    db.service.updateMany({ where, data: { thumbnailAlt: alt } }),
    db.product.updateMany({ where, data: { thumbnailAlt: alt } }),
    db.tool.updateMany({ where, data: { thumbnailAlt: alt } }),
    db.blogPost.updateMany({ where, data: { thumbnailAlt: alt } }),
    db.caseStudy.updateMany({ where, data: { thumbnailAlt: alt } }),
    db.serviceArea.updateMany({ where, data: { thumbnailAlt: alt } })
  ]);
}
export async function deleteMedia(url: string) {
  if (protectedPath(url)) throw new Error("System assets cannot be deleted.");
  const absolute = await safeFile(url);
  if (!url.startsWith("/uploads/media/")) {
    const name = path.basename(absolute);
    async function sourceUses(dir: string): Promise<boolean> {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        if (entry.isSymbolicLink() || entry.name === "generated" || entry.name.startsWith(".")) continue;
        const file = path.join(dir, entry.name);
        if (entry.isDirectory() && await sourceUses(file)) return true;
        if (entry.isFile() && /\.(tsx?|jsx?|css|json)$/.test(entry.name) && (await readFile(file, "utf8")).includes(name)) return true;
      }
      return false;
    }
    if (await sourceUses(path.join(process.cwd(), "src"))) throw new Error("This file is referenced by the website source and cannot be deleted.");
  }
  const db = getPrismaClient();
  const columns = await db.$queryRaw<{ table_name: string; column_name: string }[]>`SELECT table_name::text, column_name::text FROM information_schema.columns WHERE table_schema = 'public' AND data_type IN ('text', 'character varying', 'json', 'jsonb') AND table_name NOT IN ('MediaAsset', '_prisma_migrations')`;
  const tables = new Map<string, string[]>();
  for (const column of columns) tables.set(column.table_name, [...(tables.get(column.table_name) ?? []), column.column_name]);
  const quote = (name: string) => '"' + name.replace(/"/g, '""') + '"';
  const checks = [...tables].map(([table, fields]) => `SELECT ${"'" + table.replace(/'/g, "''") + "'"} AS source WHERE EXISTS (SELECT 1 FROM ${quote(table)} WHERE ${fields.map(field => `(position($1 in ${quote(field)}::text) > 0 OR position($2 in ${quote(field)}::text) > 0)`).join(" OR ")})`);
  const references = checks.length ? await db.$queryRawUnsafe<{source: string}[]>(checks.join(" UNION ALL "), url, decodeURIComponent(url)) : [];
  if (references.length) throw new Error("This file is referenced in database records and cannot be deleted. Remove those references first.");
  await unlink(absolute);
  await db.mediaAsset.deleteMany({ where: { path: url } });
}
