"use client";
import { scheduleLabels, type BillingTerms } from "@/features/billing/types";

export const emptyTerms: BillingTerms = { schedule: "CUSTOM", notes: "" };
const field = "mt-1 w-full rounded-md border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-primary";
export function BillingTermsFields({ value, onChange }: { value: BillingTerms; onChange: (value: BillingTerms) => void }) {
  return <div className="space-y-3">
    <label className="block text-sm font-semibold">Payment schedule
      <select className={field} value={value.schedule} onChange={e => onChange({ ...value, schedule: e.target.value as BillingTerms["schedule"] })}>
        {Object.entries(scheduleLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
    {value.schedule === "DEPOSIT" && <label className="block text-sm font-semibold">Deposit percentage (optional)
      <input type="number" min="0" max="100" step=".01" className={field} value={value.depositPercent ?? ""} onChange={e => onChange({ ...value, depositPercent: e.target.value || undefined })}/>
    </label>}
    {value.schedule === "MONTHLY" && <label className="block text-sm font-semibold">Included hours per month (optional)
      <input type="number" min="0" step=".01" className={field} value={value.includedHours ?? ""} onChange={e => onChange({ ...value, includedHours: e.target.value || undefined })}/>
    </label>}
    <label className="block text-sm font-semibold">Previously received (unverified)
      <input type="number" min="0" step=".01" className={field} value={value.reportedReceived ?? ""} onChange={e => onChange({ ...value, reportedReceived: e.target.value || undefined })}/>
    </label>
    <label className="block text-sm font-semibold">Payment terms
      <textarea maxLength={2000} rows={3} className={field} placeholder="Installments, billing dates or agreed amount already received" value={value.notes ?? ""} onChange={e => onChange({ ...value, notes: e.target.value })}/>
    </label>
  </div>;
}
