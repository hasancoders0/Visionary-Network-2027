"use client";

import { Plus, Trash2 } from "lucide-react";
import { projectBillingLabels, type BillingTerms, type ProjectBillingType } from "@/features/billing/types";
import { projectCurrencies } from "@/features/projects/project-options";

const symbols: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", BDT: "৳", AED: "د.إ" };
const field = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const label = "block text-xs font-semibold text-slate-700";
export function billingTypeForBudget(type: string, terms?: BillingTerms): ProjectBillingType {
  if (terms?.billingType) return terms.billingType;
  const normalized = type.toLowerCase();
  if (normalized === "no budget") return "NONE";
  if (normalized === "hourly") return "HOURLY";
  if (terms?.schedule === "DEPOSIT") return "PARTIAL";
  if (terms?.schedule === "MILESTONE") return "MILESTONE";
  if (terms?.schedule === "WEEKLY") return "WEEKLY";
  if (terms?.schedule === "MONTHLY" || normalized === "retainer") return "MONTHLY";
  return "FULL";
}
export function ProjectBillingFields({ value, onChange, budget, onBudget, currency, onCurrency }: {
  value: BillingTerms; onChange: (v: BillingTerms) => void; budget: string; onBudget: (v: string) => void;
  currency: string; onCurrency: (v: (typeof projectCurrencies)[number]) => void;
}) {
  const type = value.billingType ?? "FULL";
  const milestones = value.milestones ?? [];
  const symbol = symbols[currency] ?? currency;
  function changeType(next: ProjectBillingType) {
    const schedules: Record<ProjectBillingType, BillingTerms["schedule"]> = {
      FULL: "ON_COMPLETION", PARTIAL: "DEPOSIT", MILESTONE: "MILESTONE", HOURLY: "CUSTOM",
      MONTHLY: "MONTHLY", WEEKLY: "WEEKLY", NONE: "CUSTOM",
    };
    onChange({ billingType: next, schedule: schedules[next], ...(next !== "NONE" ? { notes: value.notes } : {}) });
    onBudget("");
  }
  function updateMilestone(index: number, key: "name" | "amount" | "due", v: string) {
    const next = milestones.map((m, i) => i === index ? { ...m, [key]: v } : m);
    onChange({ ...value, milestones: next });
    onBudget((next.reduce((sum, m) => sum + Math.round((Number(m.amount) || 0) * 100), 0) / 100).toFixed(2));
  }
  function removeMilestone(index: number) {
    const next = milestones.filter((_, i) => i !== index);
    onChange({ ...value, milestones: next });
    onBudget((next.reduce((sum, m) => sum + Math.round((Number(m.amount) || 0) * 100), 0) / 100).toFixed(2));
  }
  const recurring = type === "HOURLY" || type === "MONTHLY" || type === "WEEKLY";
  const rateLabel = type === "HOURLY" ? "Hourly rate" : type === "MONTHLY" ? "Monthly rate" : "Weekly rate";
  return <div className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className={label}>Billing type
        <select className={field} value={type} onChange={e => changeType(e.target.value as ProjectBillingType)}>
          {Object.entries(projectBillingLabels).filter(([key]) => key !== "NONE").map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>
      {type !== "NONE" && <label className={label}>Currency
        <select className={field} value={currency} onChange={e => onCurrency(e.target.value as (typeof projectCurrencies)[number])}>
          {projectCurrencies.map(c => <option key={c} value={c}>{c} ({symbols[c]})</option>)}
        </select>
      </label>}
    </div>
    {(type === "FULL" || type === "PARTIAL" || recurring) && <div className="grid gap-4 sm:grid-cols-2">
      <label className={label}>{recurring ? rateLabel : "Project budget"} <span className="text-rose-500">*</span>
        <span className="relative block"><span className="pointer-events-none absolute left-3 top-[19px] text-sm text-slate-500">{symbol}</span>
        <input className={field + " pl-10"} type="number" required min=".01" step=".01" value={budget} onChange={e => { onBudget(e.target.value); if (recurring) onChange({ ...value, rate: e.target.value }); }} placeholder="0.00"/></span>
      </label>
      {type === "FULL" && <label className={label}>Payment timing
        <select className={field} value={value.schedule === "UPFRONT" ? "UPFRONT" : "ON_COMPLETION"} onChange={e => onChange({ ...value, schedule: e.target.value as BillingTerms["schedule"] })}>
          <option value="UPFRONT">Upfront</option><option value="ON_COMPLETION">On completion</option>
        </select>
      </label>}
      {type === "PARTIAL" && <label className={label}>Advance received
        <span className="relative block"><span className="pointer-events-none absolute left-3 top-[19px] text-sm text-slate-500">{symbol}</span>
        <input className={field + " pl-10"} type="number" min="0" max={budget || undefined} step=".01" value={value.reportedReceived ?? ""} onChange={e => onChange({ ...value, reportedReceived: e.target.value || undefined })} placeholder="0.00"/></span>
      </label>}
      {type === "PARTIAL" && <p className="text-xs text-slate-600">Remaining balance: {currency} {Math.max(0, Number(budget || 0) - Number(value.reportedReceived || 0)).toFixed(2)}</p>}
      {type === "FULL" && <label className={label}>Previously received
        <input className={field} type="number" min="0" max={budget || undefined} step=".01" value={value.reportedReceived ?? ""} onChange={e => onChange({ ...value, reportedReceived: e.target.value || undefined })} placeholder="0.00"/>
      </label>}
      {type === "FULL" && <p className="text-xs text-slate-600">Reported payment status: {Number(value.reportedReceived || 0) >= Number(budget || 0) && Number(budget) > 0 ? "Paid" : Number(value.reportedReceived || 0) > 0 ? "Partially paid" : "Unpaid"}</p>}
    </div>}
    {type === "MILESTONE" && <div className="space-y-3">
      {milestones.map((m, i) => <div key={i} className="grid items-end gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-2">
        <label className={label}>Milestone {i + 1}<input required className={field} value={m.name} onChange={e => updateMilestone(i, "name", e.target.value)} placeholder="Deliverable name"/></label>
        <label className={label}>Amount ({symbol})<input required type="number" min=".01" step=".01" className={field} value={m.amount} onChange={e => updateMilestone(i, "amount", e.target.value)}/></label>
        <label className={label}>Due date (optional)<input type="date" className={field} value={m.due ?? ""} onChange={e => updateMilestone(i, "due", e.target.value)}/></label>
        <label className={label}>Status<select className={field} value={m.status ?? "PLANNED"} onChange={e => onChange({ ...value, milestones: milestones.map((item, index) => index === i ? { ...item, status: e.target.value as "PLANNED" | "IN_PROGRESS" | "APPROVED" } : item) })}>
          <option value="PLANNED">Planned</option><option value="IN_PROGRESS">In progress</option><option value="APPROVED">Approved</option>
        </select></label>
        <button type="button" aria-label={`Remove milestone ${i + 1}`} onClick={() => removeMilestone(i)} className="rounded p-2 text-slate-500 hover:text-rose-600"><Trash2 size={17}/></button>
      </div>)}
      <button type="button" disabled={milestones.length >= 100} onClick={() => onChange({ ...value, milestones: [...milestones, { name: "", amount: "" }] })} className="inline-flex items-center gap-1 rounded-md border border-blue-200 px-3 py-2 text-xs font-semibold text-primary"><Plus size={15}/>Add milestone</button>
      <p className="text-sm font-semibold">Project budget · {currency} {(Number(budget) || 0).toFixed(2)}</p>
    </div>}
    {type === "NONE" ? <p className="text-xs text-slate-500">Internal work. No billing or invoices required.</p> :
      <label className={label}>Billing notes (optional)<textarea className={field + " h-auto py-2"} rows={2} maxLength={2000} value={value.notes ?? ""} onChange={e => onChange({ ...value, notes: e.target.value })} placeholder="Payment agreement or billing instructions"/></label>}
  </div>;
}
