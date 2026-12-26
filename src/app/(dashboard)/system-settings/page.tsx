import { notFound } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { SystemSettingsForm } from "@/components/settings/system-settings-form";

export const metadata = { title: "System settings" };
export default async function SystemSettingsPage() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") notFound();
  return <div className="workspace-directory-layout"><SystemSettingsForm/></div>;
}
