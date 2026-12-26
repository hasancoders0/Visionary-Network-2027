import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { InvoiceDirectory, type DirectoryInvoice } from "@/components/billing/invoice-directory";
import { invoiceMetaSchema, displayInvoiceStatus } from "@/features/billing/invoice-meta";
import { invoiceSnapshotSchema } from "@/features/billing/invoice-snapshot";

export const metadata = { title: "Invoices" };
export default async function SharedInvoicesPage() {
  const user = await getAuthenticatedUser();
  if (user?.role !== "CLIENT") redirect("/dashboard");
  const rows = await getPrismaClient().projectInvoice.findMany({
    where: { sharedAt: { not: null }, sharedClient: { userId: user.id, registrationStatus: "REGISTERED" } },
    include: { payments: true, project: { select: { name: true } } }, orderBy: { number: "desc" },
  });
  const invoices: DirectoryInvoice[] = rows.map(row => {
    const meta = invoiceMetaSchema.safeParse(row.billingMeta);
    const snapshot = invoiceSnapshotSchema.safeParse(row.snapshot);
    const received = row.payments.reduce((sum, payment) => sum.add(payment.amount), row.amount.sub(row.amount));
    const dueAt = row.dueAt.toISOString().slice(0, 10);
    return { id: row.id, number: row.number, projectId: row.projectId,
      projectName: snapshot.success ? snapshot.data.projectName : row.project?.name ?? "",
      clientName: snapshot.success ? snapshot.data.clientName : user.name ?? "Client",
      clientEmail: null, description: row.description, amount: row.amount.toFixed(2), currency: row.currency,
      dueAt, received: received.toFixed(2), balance: row.amount.sub(received).toFixed(2),
      status: displayInvoiceStatus(meta.success ? meta.data : null, Number(received), Number(row.amount), dueAt), payments: [] };
  });
  return <InvoiceDirectory sharedInvoices={invoices}/>;
}
