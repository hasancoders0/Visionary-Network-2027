import type { WorkDiaryEntry } from "@/components/work-diary/types";
import { HourlyActivityGraph } from "@/components/work-diary/hourly-activity-graph";
import { WorkDiaryScreenshotTimeline } from "@/components/work-diary/work-diary-screenshot-timeline";

function formatHours(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function WorkDiaryDayDetails({ entries, manualMinutes = 0, date }: { entries: WorkDiaryEntry[]; manualMinutes?: number; date: string }) {
  const formattedDate = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
  return <section aria-labelledby="work-diary-day-title" className="mt-6 w-full border-t border-slate-200 pt-5">
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-primary">Selected day</p><h4 id="work-diary-day-title" className="mt-1 text-sm font-bold text-slate-900">{formattedDate}</h4></div></div>
    <div className="space-y-8">
      {entries.map((entry, index) => <article key={entry.employeeId ?? `${entry.employeeName ?? "employee"}-${index}`} className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h5 className="text-sm font-bold text-slate-900">{entry.employeeName ?? "Employee activity"}</h5><p className="text-xs font-semibold tabular-nums text-slate-600">{formatHours(entry.workedMinutes + (entry.manualMinutes ?? 0))}</p></div>
        <WorkDiaryScreenshotTimeline screenshots={entry.screenshots} />
        {entry.notes?.map((note, noteIndex) => <p key={`${entry.employeeId ?? index}-note-${noteIndex}`} className="rounded-md bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">{note}</p>)}
        <HourlyActivityGraph activity={entry.hourlyActivity ?? []} />
      </article>)}
      {manualMinutes > 0 && <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs"><span className="font-medium text-slate-600">Manual time · not assigned to an employee</span><span className="font-semibold tabular-nums text-slate-800">{formatHours(manualMinutes)}</span></div>}
      {!entries.length && manualMinutes === 0 && <p className="rounded-md bg-slate-50 px-4 py-5 text-xs text-slate-500">No employee activity recorded for this date.</p>}
    </div>
  </section>;
}
