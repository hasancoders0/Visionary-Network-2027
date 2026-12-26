import type { ReactNode } from "react";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import { SystemPreferencesProvider } from "@/components/settings/system-preferences";
import { getSystemSettings } from "@/lib/system/settings";
import { systemDefaults } from "@/lib/system/shared";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  if (!await getAuthenticatedUser()) redirect("/login");
  const settings = await getSystemSettings().catch(() => systemDefaults);
  return <SystemPreferencesProvider value={settings}><DashboardShell>{children}</DashboardShell></SystemPreferencesProvider>;
}
