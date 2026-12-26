import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { InvoiceDirectory } from "@/components/billing/invoice-directory";
export const metadata = { title: "Invoices" };
export default async function InvoicesPage() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") redirect("/dashboard");
  return <InvoiceDirectory/>;
}
