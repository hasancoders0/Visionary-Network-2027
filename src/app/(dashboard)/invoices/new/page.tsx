import { getSystemSettings } from "@/lib/system/settings";
import { systemDefaults } from "@/lib/system/shared";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { InvoiceEditor } from "@/components/billing/invoice-editor";

export const metadata = { title: "New invoice" };
export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ projectId?: string }> }) {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") redirect("/dashboard");
  const { projectId } = await searchParams;
  const settings = await getSystemSettings().catch(() => systemDefaults);
  return <InvoiceEditor initialProjectId={projectId} defaultCurrency={settings.defaultCurrency}/>;
}

