export const mediaExtensions = {
  image: ["jpg", "jpeg", "png", "webp", "gif", "avif", "svg", "bmp", "tif", "tiff", "ico", "heic", "heif"],
  pdf: ["pdf"],
  video: ["mp4", "webm", "mov", "m4v", "ogv", "avi", "mkv"]
} as const;
export type MediaKind = keyof typeof mediaExtensions;
export type MediaItem = { url: string; name: string; kind: MediaKind; size: number; alt: string; protected: boolean; modified: string };
export function mediaKind(name: string): MediaKind | null {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  return (Object.keys(mediaExtensions) as MediaKind[]).find(kind => (mediaExtensions[kind] as readonly string[]).includes(ext)) ?? null;
}
