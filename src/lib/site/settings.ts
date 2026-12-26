import { unstable_cache } from "next/cache";
import { getPrismaClient } from "@/lib/database/prisma";

export const defaultSiteSettings = {
  siteTitle: "Visionary Network",
  tagline: "Digital services that help ambitious businesses build, connect, and grow.",
  logoUrl: "/assets/logo.svg",
  faviconUrl: "/assets/favicon.svg",
  openGraphImageUrl: "",
  headerCode: "",
  defaultSeoTitle: "Visionary Network | Digital Services",
  defaultSeoDescription: "Websites, applications, SEO, and digital marketing for growing businesses.",
  publicContact: { email: "hello@visionary.test", phone: "+1 555 010 2026", address: "", whatsapp: "" },
  socialLinks: { facebook: "https://www.facebook.com/", linkedin: "https://www.linkedin.com/", youtube: "", github: "" }
};
export type SiteSettingsView = typeof defaultSiteSettings;
function strings(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}
export const getSiteSettings = unstable_cache(async (): Promise<SiteSettingsView> => {
  const row = await getPrismaClient().siteSettings.findUnique({ where: { id: "default" } });
  if (!row) return defaultSiteSettings;
  return {
    siteTitle: row.siteTitle, tagline: row.tagline ?? defaultSiteSettings.tagline,
    logoUrl: row.logoUrl || defaultSiteSettings.logoUrl, faviconUrl: row.faviconUrl || defaultSiteSettings.faviconUrl,
    openGraphImageUrl: row.openGraphImageUrl ?? "", defaultSeoTitle: row.defaultSeoTitle ?? defaultSiteSettings.defaultSeoTitle,
    headerCode: row.headerCode ?? "",
    defaultSeoDescription: row.defaultSeoDescription ?? defaultSiteSettings.defaultSeoDescription,
    publicContact: { ...defaultSiteSettings.publicContact, ...strings(row.publicContact) },
    socialLinks: { ...defaultSiteSettings.socialLinks, ...strings(row.socialLinks) }
  };
}, ["public-site-settings-v1"], { revalidate: 900, tags: ["site-settings"] });
