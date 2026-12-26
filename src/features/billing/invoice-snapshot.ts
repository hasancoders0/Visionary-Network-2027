import { z } from "zod";

export const invoiceSnapshotSchema = z.object({
  projectName: z.string().trim().max(180),
  clientName: z.string().trim().min(1).max(180),
  companyName: z.string().trim().max(180),
  clientEmail: z.union([z.email(), z.literal("")]),
});

export type InvoiceSnapshot = z.infer<typeof invoiceSnapshotSchema>;
