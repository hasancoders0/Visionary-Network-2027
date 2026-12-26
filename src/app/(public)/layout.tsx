import { defaultSiteSettings, getSiteSettings } from "@/lib/site/settings";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { StructuredData } from "@/lib/seo/structured-data";
import { absoluteUrl } from "@/lib/seo/public-seo";

// Refresh public pages periodically and on successful CMS writes.
export const revalidate = 300;

export default async function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  const settings = await getSiteSettings().catch(() => defaultSiteSettings);
  return (
    <div className="min-h-screen bg-background">
      <StructuredData data={{ "@context": "https://schema.org", "@type": "Organization", name: settings.siteTitle, url: absoluteUrl("/"), ...(settings.logoUrl ? { logo: absoluteUrl(settings.logoUrl) } : {}) }}/>
      <SiteHeader settings={settings} />
      {children}
      <SiteFooter settings={settings} />
    </div>
  );
}

