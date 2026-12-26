import type { OpportunityFollowUpSlot } from "@/features/opportunities/opportunity-types";

const dateClass = "mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

export function OpportunityFollowUpFields({ value, onChange }: { value: OpportunityFollowUpSlot[]; onChange: (schedule: OpportunityFollowUpSlot[]) => void }) {
  return <div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{value.map((slot, index) => <div key={index} className={`rounded-md border p-3.5 transition ${slot.active ? "border-blue-200 bg-blue-50/40" : "border-slate-200 bg-white"}`}>
      <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700"><input type="checkbox" checked={slot.active} onChange={(event) => onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, active: event.target.checked } : item))} className="size-4 accent-blue-600"/>Follow-up {index + 1}</label>
      <input aria-label={`Follow-up ${index + 1} date`} type="date" required={slot.active} disabled={!slot.active} value={slot.date} onChange={(event) => onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, date: event.target.value } : item))} className={dateClass}/>
    </div>)}</div>
  </div>;
}
