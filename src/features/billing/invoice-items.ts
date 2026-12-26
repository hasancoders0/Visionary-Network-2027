import { z } from "zod";
import { moneyPattern } from "./types";

export const invoiceItemsSchema = z.array(z.object({
  description: z.string().trim().min(1).max(2000),
  amount: z.string().regex(moneyPattern).refine(value => Number(value) > 0),
})).min(1).max(100);
export type InvoiceItem = z.infer<typeof invoiceItemsSchema>[number];

export function invoiceTotal(items: InvoiceItem[]) {
  const cents = items.reduce((sum, item) => {
    const [whole, fraction = ""] = item.amount.split(".");
    return sum + Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  }, 0);
  return (cents / 100).toFixed(2);
}

export function parseInvoiceItems(items: unknown, description: string, amount: string): InvoiceItem[] {
  const parsed = invoiceItemsSchema.safeParse(items);
  return parsed.success ? parsed.data : [{ description, amount }];
}

export function validateInvoiceItems(items: unknown, description: unknown, amount: unknown) {
  const parsed = invoiceItemsSchema.safeParse(items ?? [{ description, amount }]);
  if (!parsed.success) return null;
  const total = invoiceTotal(parsed.data);
  if (!moneyPattern.test(total)) return null;
  return { items: parsed.data, amount: total, description: parsed.data[0].description };
}
