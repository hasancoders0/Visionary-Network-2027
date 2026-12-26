import { PublicNotFoundPage } from "@/components/public/not-found-page";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { defaultSiteSettings, getSiteSettings } from "@/lib/site/settings";

export default async function NotFound() {
  const settings = await getSiteSettings().catch(() => defaultSiteSettings);
  return <div className="min-h-screen bg-background">
    <SiteHeader settings={settings}/>
    <PublicNotFoundPage/>
    <SiteFooter settings={settings}/>
  </div>;
}
