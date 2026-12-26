import { getPrismaClient } from "@/lib/database/prisma";
import { Prisma } from "@/generated/prisma/client";
import type { InvoicePdfData } from "./invoice-pdf";
import { invoiceSnapshotSchema } from "./invoice-snapshot";
import { parseInvoiceItems } from "./invoice-items";
import { invoiceMetaSchema, displayInvoiceStatus } from "./invoice-meta";

export const invoiceUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function getInvoicePdfData(id: string): Promise<InvoicePdfData | null> {
  if (!invoiceUuid.test(id)) return null;
  const i = await getPrismaClient().projectInvoice.findUnique({ where: { id }, include: { payments: true, project: { include: { client: true } } } });
  if (!i) return null;
  const paid = i.payments.reduce((sum, p) => sum.add(p.amount), new Prisma.Decimal(0));
  const snapshot = invoiceSnapshotSchema.safeParse(i.snapshot);
  const meta = invoiceMetaSchema.safeParse(i.billingMeta);
  return { number: i.number, projectName: snapshot.success ? snapshot.data.projectName : i.project?.name ?? "",
    clientName: snapshot.success ? snapshot.data.clientName : i.project?.client.fullName ?? "",
    clientEmail: snapshot.success ? snapshot.data.clientEmail || null : i.project?.client.email ?? null,
    companyName: snapshot.success ? snapshot.data.companyName || null : i.project?.client.companyName ?? null, description: i.description,
    items: parseInvoiceItems(i.items, i.description, i.amount.toFixed(2)), currency: i.currency, amount: i.amount.toFixed(2),
    received: paid.toFixed(2), balance: i.amount.sub(paid).toFixed(2), issued: i.issuedAt.toISOString().slice(0,10), due: i.dueAt.toISOString().slice(0,10),
    note: meta.success ? meta.data.note : "", contactPhone: meta.success ? meta.data.contactPhone : "", displayStatus: displayInvoiceStatus(meta.success ? meta.data : null, Number(paid), Number(i.amount), i.dueAt.toISOString().slice(0,10)) };
}
