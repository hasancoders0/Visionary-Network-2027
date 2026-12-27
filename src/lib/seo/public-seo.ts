import type { Metadata } from "next";
import { defaultSiteSettings, getSiteSettings } from "@/lib/site/settings";

export function siteOrigin() {
  const value = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (value) {
    try {
      const url = new URL(value);
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      if ((url.protocol === "https:" && (!local || process.env.NODE_ENV !== "production")) ||
          (url.protocol === "http:" && local && process.env.NODE_ENV !== "production")) return url.origin;
    } catch {}
  }
  return process.env.NODE_ENV === "production" ? "https://vnet-it.com" : "http://localhost:3000";
}
export function indexableSite() {
  return process.env.SITE_INDEXING_DISABLED !== "true" &&
    (process.env.NODE_ENV !== "production" || siteOrigin().startsWith("https://"));
}
export function absoluteUrl(value: string) {
  try { return new URL(value, siteOrigin()).toString(); } catch { return siteOrigin(); }
}
export async function publicMetadata({ title, description, path, image, type = "website", home = false }: {
  title?: string; description?: string; path: string; image?: string | null; type?: "website" | "article"; home?: boolean;
}): Promise<Metadata> {
  const site = await getSiteSettings().catch(() => defaultSiteSettings);
  const pageTitle = home ? site.defaultSeoTitle : title || site.siteTitle;
  const desc = (description || site.defaultSeoDescription).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const url = absoluteUrl(path);
  const socialImage = image || site.openGraphImageUrl;
  const images = socialImage ? [{ url: absoluteUrl(socialImage), alt: pageTitle }] : undefined;
  return {
    title: home ? { absolute: pageTitle } : pageTitle,
    description: desc,
    alternates: { canonical: url },
    robots: { index: indexableSite(), follow: indexableSite() },
    openGraph: { type, url, siteName: site.siteTitle, title: pageTitle, description: desc, ...(images ? { images } : {}) },
    twitter: { card: images ? "summary_large_image" : "summary", title: pageTitle, description: desc, ...(images ? { images: images.map(i => i.url) } : {}) }
  };
}
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
