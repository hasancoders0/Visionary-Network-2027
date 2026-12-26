import { notFound } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getSiteSettings } from "@/lib/site/settings";
import { SiteSettingsForm } from "@/components/settings/site-settings-form";

export const metadata = { title: "Site settings" };
export default async function SiteSettingsPage() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") notFound();
  return <div className="workspace-directory-layout"><SiteSettingsForm initial={await getSiteSettings()} /></div>;
}
