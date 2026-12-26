import { z } from "zod";

export const projectBillingLabels = {
  FULL: "Full payment", PARTIAL: "Partial payment", MILESTONE: "Milestone payment",
  HOURLY: "Hourly payment", MONTHLY: "Monthly payment", WEEKLY: "Weekly payment", NONE: "No budget",
} as const;
export type ProjectBillingType = keyof typeof projectBillingLabels;
const milestoneSchema = z.object({
  name: z.string().trim().min(1).max(180),
  amount: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/).refine(v => Number(v) > 0),
  due: z.string().optional(),
  status: z.enum(["PLANNED", "IN_PROGRESS", "APPROVED"]).optional(),
});

export const billingTermsSchema = z.object({
  schedule: z.enum(["UPFRONT", "DEPOSIT", "MILESTONE", "ON_COMPLETION", "WEEKLY", "MONTHLY", "CUSTOM"]),
  depositPercent: z.string().regex(/^\d{1,3}(\.\d{1,2})?$/).refine(v => Number(v) <= 100).optional(),
  reportedReceived: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/).optional(),
  notes: z.string().trim().max(2000).optional(),
  includedHours: z.string().regex(/^\d{1,5}(\.\d{1,2})?$/).optional(),
  billingType: z.enum(["FULL", "PARTIAL", "MILESTONE", "HOURLY", "MONTHLY", "WEEKLY", "NONE"]).optional(),
  milestones: z.array(milestoneSchema).max(100).optional(),
  rate: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/).optional(),
});
export type BillingTerms = z.infer<typeof billingTermsSchema>;
export function budgetTypeForBilling(type: ProjectBillingType): "FIXED_PRICE" | "HOURLY" | "RETAINER" | "NO_BUDGET" {
  return type === "NONE" ? "NO_BUDGET" : type === "HOURLY" ? "HOURLY" :
    type === "MONTHLY" || type === "WEEKLY" ? "RETAINER" : "FIXED_PRICE";
}
export function validProjectBilling(terms: BillingTerms, budget: number | null, budgetType: string) {
  const type = terms.billingType;
  if (!type) return true; // Existing projects may use the earlier schedule format.
  const expected = type === "NONE" ? "NO_BUDGET" : type === "HOURLY" ? "HOURLY" :
    type === "MONTHLY" || type === "WEEKLY" ? "RETAINER" : "FIXED_PRICE";
  if (budgetType !== expected) return false;
  if (type === "NONE") return budget === null;
  if (budget === null || !Number.isFinite(budget) || budget <= 0) return false;
  if ((type === "FULL" || type === "PARTIAL") && Number(terms.reportedReceived || 0) > budget) return false;
  if (type === "MILESTONE") {
    if (!terms.milestones?.length || terms.milestones.some(m => m.due && !validDate(m.due))) return false;
    const cents = terms.milestones.reduce((sum, m) => sum + Math.round(Number(m.amount) * 100), 0);
    if (cents !== Math.round(budget * 100)) return false;
  }
  if (type === "HOURLY" || type === "MONTHLY" || type === "WEEKLY")
    return Boolean(terms.rate && Number(terms.rate) > 0 && Math.round(Number(terms.rate) * 100) === Math.round(budget * 100));
  return true;
}
export const scheduleLabels: Record<BillingTerms["schedule"], string> = {
  UPFRONT: "Full upfront", DEPOSIT: "Deposit / partial payment", MILESTONE: "Milestones",
  ON_COMPLETION: "On completion", WEEKLY: "Weekly", MONTHLY: "Monthly", CUSTOM: "Custom schedule",
};
export const moneyPattern = /^\d{1,10}(\.\d{1,2})?$/;
export const validDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
