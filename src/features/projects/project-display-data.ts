export type ProjectAsset = { label?: string; url?: string };
export type ProjectTeamMember = { id?: string; name: string; title?: string; role?: string };

export function isHttpUrl(value: string | undefined) {
  return Boolean(value && /^https?:\/\//i.test(value));
}

export function parseProjectAssets(value: string | undefined): ProjectAsset[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is ProjectAsset => Boolean(item && typeof item === "object" && "url" in item && typeof item.url === "string" && isHttpUrl(item.url))) : [];
  } catch {
    return [];
  }
}

export function parseProjectTeam(value: string | undefined): ProjectTeamMember[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is ProjectTeamMember => Boolean(item && typeof item === "object" && "name" in item && typeof item.name === "string")) : [];
  } catch {
    return [];
  }
}
