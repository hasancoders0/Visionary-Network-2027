export function slugifyTitle(value: string) {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "item";
}

export function makeProjectSlug(name: string, projectNumber: number | null | undefined, fallbackId: string) {
  return `${slugifyTitle(name)}-${projectNumber ?? fallbackId.slice(0, 8)}`;
}

export function makeTaskSlug(title: string, taskNumber: number | null | undefined, fallbackId: string) {
  return `${slugifyTitle(title)}-${taskNumber ?? fallbackId.slice(0, 8)}`;
}

export function trailingNumericId(slug: string) {
  const match = slug.match(/-(\d+)$/);
  return match ? Number(match[1]) : null;
}
