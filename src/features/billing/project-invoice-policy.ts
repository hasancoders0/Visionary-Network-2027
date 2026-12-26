import { Prisma } from "@/generated/prisma/client";
import { billingTermsSchema } from "./types";
import { invoiceMetaSchema } from "./invoice-meta";

// Serialize invoice changes for the same project before checking its billed total.
export async function checkProjectInvoice(tx: Prisma.TransactionClient, projectId: string, amount: string,
  currency: string | undefined, status: string | undefined, excludeId?: string) {
  await tx.$queryRaw`SELECT 1 FROM "Project" WHERE "id" = ${projectId}::uuid FOR UPDATE`;
  const project = await tx.project.findUnique({ where: { id: projectId }, select: {
    budgetType: true, budgetAmount: true, currency: true, billingTerms: true,
  } });
  if (!project) return "Project unavailable.";
  if (project.budgetType === "NO_BUDGET") return "Internal projects with no budget cannot be invoiced.";
  if (status === "VOID") return null;
  if (project.currency && currency && project.currency !== currency) return `Use the project currency (${project.currency}).`;
  const terms = billingTermsSchema.safeParse(project.billingTerms);
  const type = terms.success ? terms.data.billingType : undefined;
  if (!project.budgetAmount || !(type ? ["FULL", "PARTIAL", "MILESTONE"].includes(type) : project.budgetType === "FIXED_PRICE")) return null;
  const rows = await tx.projectInvoice.findMany({ where: { projectId, ...(excludeId ? { id: { not: excludeId } } : {}) },
    select: { amount: true, billingMeta: true, currency: true } });
  const active = rows.filter(row => { const meta = invoiceMetaSchema.safeParse(row.billingMeta); return !meta.success || meta.data.status !== "VOID"; });
  if (active.some(row => row.currency !== project.currency)) return "Existing invoices use a different currency. Review the project billing records first.";
  const billed = active.reduce((sum, row) => sum.add(row.amount), new Prisma.Decimal(0));
  if (billed.add(amount).gt(project.budgetAmount)) {
    const remaining = Prisma.Decimal.max(project.budgetAmount.sub(billed), 0).toFixed(2);
    return `Invoice exceeds the project budget. ${project.currency ?? ""} ${remaining} remains unbilled.`;
  }
  return null;
}
