import { z } from "zod";

export const invoiceStatuses = ["DRAFT", "SENT", "PARTIAL", "PAID", "OVERDUE", "VOID"] as const;
export type InvoiceStatus = typeof invoiceStatuses[number];
export const paymentMethods = ["Bank transfer", "PayPal", "Payoneer", "Marketplace", "Cash", "Other"] as const;
export const receiptSchema = z.object({
  name: z.string().min(1).max(180),
  mime: z.enum(["application/pdf", "image/png", "image/jpeg"]),
  base64: z.string().max(2_800_000).regex(/^[A-Za-z0-9+/]+={0,2}$/),
});
export const invoiceMetaSchema = z.object({
  status: z.enum(invoiceStatuses).default("DRAFT"),
  paymentMethod: z.enum(paymentMethods).optional(),
  transactionReference: z.string().trim().max(500).default(""),
  contactPhone: z.string().trim().max(80).default(""),
  note: z.string().trim().max(5000).default(""),
  receipt: receiptSchema.nullable().default(null),
});
export type InvoiceMeta = z.infer<typeof invoiceMetaSchema>;
export const emptyInvoiceMeta: InvoiceMeta = { status: "DRAFT", transactionReference: "", contactPhone: "", note: "", receipt: null };

export function validInvoiceMeta(meta: InvoiceMeta, received: number, total: number, due: string) {
  if (meta.status === "PAID" && received !== total) return false;
  if (meta.status === "PARTIAL" && !(received > 0 && received < total)) return false;
  if (["DRAFT", "SENT", "OVERDUE", "VOID"].includes(meta.status) && received !== 0) return false;
  if (meta.status === "OVERDUE" && due >= new Date().toISOString().slice(0, 10)) return false;
  if (meta.receipt) {
    if (!["PARTIAL", "PAID"].includes(meta.status)) return false;
    const bytes = Buffer.from(meta.receipt.base64, "base64");
    if (bytes.length > 2 * 1024 * 1024) return false;
    const magic = meta.receipt.mime === "application/pdf" ? Buffer.from("%PDF-") :
      meta.receipt.mime === "image/png" ? Buffer.from([137,80,78,71,13,10,26,10]) : Buffer.from([255,216,255]);
    if (!bytes.subarray(0, magic.length).equals(magic)) return false;
  }
  return true;
}

export function displayInvoiceStatus(meta: InvoiceMeta | null, received: number, total: number, due: string) {
  if (meta?.status === "VOID") return "Void";
  if (meta?.status === "DRAFT" && received === 0) return "Draft";
  if (received >= total) return "Paid";
  if (received > 0) return "Partially paid";
  if (due < new Date().toISOString().slice(0, 10)) return "Overdue";
  return "Sent";
}
