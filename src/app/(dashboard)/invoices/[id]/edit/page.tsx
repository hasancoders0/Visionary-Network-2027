import { notFound } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getInvoicePdfData, invoiceUuid } from "@/features/billing/invoice-data";
import { getPrismaClient } from "@/lib/database/prisma";
import { InvoiceEditor } from "@/components/billing/invoice-editor";
import { invoiceMetaSchema, emptyInvoiceMeta } from "@/features/billing/invoice-meta";

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") notFound();
  const { id } = await params;
  if (!invoiceUuid.test(id)) notFound();
  const record = await getPrismaClient().projectInvoice.findUnique({ where: { id }, select: { projectId: true, billingMeta: true } });
  const data = await getInvoicePdfData(id);
  if (!record || !data) notFound();
  const parsed = invoiceMetaSchema.safeParse(record.billingMeta);
  const meta = parsed.success ? parsed.data : { ...emptyInvoiceMeta, status: Number(data.balance) <= 0 ? "PAID" as const : Number(data.received) > 0 ? "PARTIAL" as const : "SENT" as const };

  return <InvoiceEditor invoice={{ id, number: data.number, projectId: record.projectId, currency: data.currency, meta,
    amount: data.amount, description: data.description, items: data.items, issued: data.issued, due: data.due, received: data.received,
    snapshot: { projectName: data.projectName, clientName: data.clientName, companyName: data.companyName ?? "", clientEmail: data.clientEmail ?? "" } }}/>;
}
