"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Check, Clock3, Hourglass, LockKeyhole, Pencil, X } from "lucide-react";
import { WorkDiaryCalendar } from "@/components/work-diary/work-diary-calendar";
import { WorkDiaryDayDetails } from "@/components/work-diary/work-diary-day-details";
import type { WorkDiaryEntry } from "@/components/work-diary/types";
import { aggregateWorkDiaryEntries, groupWorkDiaryEntriesByDate } from "@/features/work-diary/work-diary-aggregation";

const DAY_MS = 86_400_000;
const pad = (value: number) => String(value).padStart(2, "0");
const makeDateKey = (date: Date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

function bangladeshToday() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (name: string) => parts.find((item) => item.type === name)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function weekDates(dateKey: string) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - ((date.getUTCDay() + 6) % 7)));
  return Array.from({ length: 7 }, (_, index) => makeDateKey(new Date(monday.getTime() + index * DAY_MS)));
}

function hours(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

function sumMinutes(dates: string[], records: Map<string, WorkDiaryEntry>) {
  return dates.reduce((total, date) => total + (records.get(date)?.workedMinutes ?? 0) + (records.get(date)?.manualMinutes ?? 0), 0);
}

function rangeLabel(dates: string[]) {
  if (!dates.length) return "Selected week";
  const first = new Date(`${dates[0]}T00:00:00Z`);
  const last = new Date(`${dates[dates.length - 1]}T00:00:00Z`);
  const sameMonth = first.getUTCMonth() === last.getUTCMonth();
  const month = (date: Date) => new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date);
  return sameMonth ? `${month(first)} ${first.getUTCDate()}–${last.getUTCDate()}, ${last.getUTCFullYear()}` : `${month(first)} ${first.getUTCDate()} – ${month(last)} ${last.getUTCDate()}, ${last.getUTCFullYear()}`;
}

function Metric({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: typeof Clock3 }) {
  return <div className="min-w-0 py-1">
    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500"><Icon size={13} className="text-primary" />{label}</p>
    <p className="mt-1 text-lg font-bold tabular-nums text-slate-950">{value}</p>
    <p className="mt-0.5 text-[10px] text-slate-400">{note}</p>
  </div>;
}

export function WorkDiary({ entries, projectStartDate, dailyLimitHours = 8, weeklyLimitHours = 52, retentionMonths = 2, canEditManual = false, assignedEmployeeCount, contextLabel = "Project activity", initialManualMinutesByDate = {}, onSaveManual }: {
  entries: WorkDiaryEntry[];
  projectStartDate?: string;
  dailyLimitHours?: number;
  weeklyLimitHours?: number;
  retentionMonths?: number;
  canEditManual?: boolean;
  assignedEmployeeCount?: number;
  contextLabel?: string;
  initialManualMinutesByDate?: Record<string, number>;
  onSaveManual?: (date: string, minutes: number) => Promise<void>;
}) {
  const today = bangladeshToday();
  const todayDate = new Date(`${today}T00:00:00Z`);
  const retentionStart = makeDateKey(new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth() - retentionMonths, 1)));
  const minDate = retentionStart;
  const maxDate = today;
  const [selectedDate, setSelectedDate] = useState(today);
  const [manualMinutesByDate, setManualMinutesByDate] = useState<Record<string, number>>(initialManualMinutesByDate);
  const [editingDate, setEditingDate] = useState("");
  const [manualHoursDraft, setManualHoursDraft] = useState("");
  const [manualSaveError, setManualSaveError] = useState("");
  const [savingManual, setSavingManual] = useState(false);
  const manualHoursValid = manualHoursDraft.trim() !== "" && Number.isFinite(Number(manualHoursDraft)) && Number(manualHoursDraft) >= 0 && Number(manualHoursDraft) <= 24;
  const week = useMemo(() => weekDates(selectedDate), [selectedDate]);
  const entriesByDate = useMemo(() => groupWorkDiaryEntriesByDate(entries), [entries]);
  const recordsByDate = useMemo(() => {
    const records = new Map<string, WorkDiaryEntry>();
    for (const [date, dayEntries] of entriesByDate) records.set(date, aggregateWorkDiaryEntries(date, dayEntries, manualMinutesByDate[date] ?? 0));
    for (const [date, manualMinutes] of Object.entries(manualMinutesByDate)) {
      if (!records.has(date)) records.set(date, aggregateWorkDiaryEntries(date, [], manualMinutes));
    }
    return records;
  }, [entriesByDate, manualMinutesByDate]);
  const calendarEntries = useMemo(() => Array.from(recordsByDate.values()), [recordsByDate]);
  const inferredEmployeeCount = new Set(entries.map((entry) => entry.employeeId ?? entry.employeeName).filter(Boolean)).size;
  const assignedCount = assignedEmployeeCount ?? inferredEmployeeCount;
  const capacityCount = assignedEmployeeCount === undefined ? Math.max(1, inferredEmployeeCount) : assignedEmployeeCount;
  const teamDailyLimitHours = dailyLimitHours * capacityCount;
  const teamWeeklyLimitHours = weeklyLimitHours * capacityCount;
  const currentWeek = weekDates(today);
  const lastWeek = weekDates(makeDateKey(new Date(todayDate.getTime() - 7 * DAY_MS)));
  const selectedWeekMinutes = sumMinutes(week, recordsByDate);
  const todayMinutes = (recordsByDate.get(today)?.workedMinutes ?? 0) + (recordsByDate.get(today)?.manualMinutes ?? 0);
  const thisWeekMinutes = sumMinutes(currentWeek, recordsByDate);
  const lastWeekMinutes = sumMinutes(lastWeek, recordsByDate);
  const sinceStartMinutes = calendarEntries.filter((entry) => !projectStartDate || entry.date >= projectStartDate).reduce((total, entry) => total + entry.workedMinutes + (entry.manualMinutes ?? 0), 0);
  const selectedEntries = entriesByDate.get(selectedDate) ?? [];
  const selectedManualMinutes = manualMinutesByDate[selectedDate] ?? 0;
  const projectNotStarted = Boolean(projectStartDate && projectStartDate > today);

  useEffect(() => setManualMinutesByDate(initialManualMinutesByDate), [initialManualMinutesByDate]);

  function startManualEdit(date: string) {
    setSelectedDate(date);
    setEditingDate(date);
    setManualHoursDraft(((manualMinutesByDate[date] ?? 0) / 60).toString());
  }

  async function saveManualEdit(date: string) {
    const enteredHours = Number(manualHoursDraft);
    if (!Number.isFinite(enteredHours) || enteredHours < 0 || enteredHours > 24) return;
    const minutes = Math.round(enteredHours * 60);
    setSavingManual(true);
    setManualSaveError("");
    try {
      await onSaveManual?.(date, minutes);
      setManualMinutesByDate((current) => ({ ...current, [date]: minutes }));
      setEditingDate("");
    } catch (error) {
      setManualSaveError(error instanceof Error ? error.message : "Could not save manual hours.");
    } finally {
      setSavingManual(false);
    }
  }

  return <div className="space-y-5">
    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">{contextLabel}</p><div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1"><h2 className="font-heading text-lg font-bold text-slate-950">Work Diary</h2>{assignedEmployeeCount !== undefined && <span className="text-xs text-slate-500">{assignedCount} {assignedCount === 1 ? "employee" : "employees"} assigned</span>}</div></div>
      <p className="text-[11px] text-slate-500">8 hr daily limit per employee <span className="px-1.5 text-slate-300">·</span> 52 hr weekly limit per employee</p>
    </div>

    {manualSaveError && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{manualSaveError}</p>}

    <div className="grid gap-4 rounded-md bg-slate-50/80 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
      <Metric label="Today" value={hours(todayMinutes)} note={`of ${teamDailyLimitHours} hr ${assignedEmployeeCount === undefined ? "daily" : "team daily"} limit`} icon={Clock3} />
      <Metric label="This week" value={hours(thisWeekMinutes)} note={`of ${teamWeeklyLimitHours} hr ${assignedEmployeeCount === undefined ? "weekly" : "team weekly"} limit`} icon={Activity} />
      <Metric label="Last week" value={hours(lastWeekMinutes)} note="Monday to Sunday" icon={Clock3} />
      <Metric label="Since start" value={hours(sinceStartMinutes)} note="Project total" icon={Activity} />
    </div>

    {projectNotStarted ? <p className="rounded-md bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">The project has not started yet.</p> : <div className="grid gap-6 xl:grid-cols-[minmax(250px,19rem)_minmax(0,1fr)]">
      <WorkDiaryCalendar minDate={minDate} maxDate={maxDate} selectedDate={selectedDate} onSelect={setSelectedDate} entries={calendarEntries} />
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-3 border-b border-slate-200 pb-3"><h3 className="text-sm font-bold text-slate-900">{rangeLabel(week)}</h3><p className="text-xs font-semibold tabular-nums text-slate-500">{hours(selectedWeekMinutes)}</p></div>
        <div className="divide-y divide-slate-100">
          {week.map((date) => {
            const entry = recordsByDate.get(date);
            const trackedMinutes = entry?.workedMinutes ?? 0;
            const manualMinutes = entry?.manualMinutes ?? 0;
            const minutes = trackedMinutes + manualMinutes;
            const limitMinutes = teamDailyLimitHours * 60;
            const scaleMinutes = Math.max(limitMinutes, minutes, 1);
            const regularTracked = Math.min(trackedMinutes, limitMinutes);
            const regularManual = Math.min(manualMinutes, Math.max(0, limitMinutes - regularTracked));
            const overtimeMinutes = Math.max(0, minutes - limitMinutes);
            const selected = date === selectedDate;
            const day = new Date(`${date}T00:00:00Z`);
            const dayName = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(day);
            const isFuture = date > today;
            const outsideRetention = date < minDate;
            const canManuallyEditDate = canEditManual && date < today && !outsideRetention;
            const isEditing = editingDate === date;
            const dateContent = <span className="min-w-0"><span className="block truncate text-xs font-semibold text-slate-800">{day.getUTCDate()} {dayName}</span>{isFuture && <span className="mt-0.5 block text-[10px] text-slate-400">Upcoming</span>}</span>;
            const progressBar = <span className="relative h-2 overflow-hidden rounded-full bg-slate-100">
              {regularTracked > 0 && <span className="absolute inset-y-0 left-0 bg-emerald-500" style={{ width: `${regularTracked / scaleMinutes * 100}%` }} />}
              {regularManual > 0 && <span className="absolute inset-y-0 bg-blue-500" style={{ left: `${regularTracked / scaleMinutes * 100}%`, width: `${regularManual / scaleMinutes * 100}%` }} />}
              {overtimeMinutes > 0 && <span className="absolute inset-y-0 right-0 bg-rose-500" style={{ width: `${overtimeMinutes / scaleMinutes * 100}%` }} />}
            </span>;
            return <div key={date} className={`grid items-center gap-2 px-1 py-2 grid-cols-[minmax(6.5rem,8rem)_minmax(0,1fr)_5.5rem_3.5rem] sm:grid-cols-[minmax(8rem,9rem)_minmax(0,1fr)_5.5rem_3.5rem] ${selected ? "bg-blue-50/50" : ""}`}>
              {isEditing ? <>
                {dateContent}
                {progressBar}
                <label className="sr-only" htmlFor={`manual-hours-${date}`}>Manual hours for {date}</label>
                <input id={`manual-hours-${date}`} autoFocus type="number" min="0" max="24" step="0.25" value={manualHoursDraft} onChange={(event) => setManualHoursDraft(event.target.value)} className="h-8 w-full rounded-md border border-slate-200 px-2 text-xs tabular-nums outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" />
                <div className="flex items-center justify-end gap-0.5">
                  <button type="button" disabled={!manualHoursValid || savingManual} onClick={() => void saveManualEdit(date)} aria-label={`Save manual time for ${date}`} title="Save" className="inline-flex size-6 items-center justify-center rounded text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"><Check size={14} /></button>
                  <button type="button" onClick={() => setEditingDate("")} aria-label="Cancel manual time edit" title="Cancel" className="inline-flex size-6 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={14} /></button>
                </div>
              </> : <>
                <button type="button" disabled={isFuture || outsideRetention} aria-pressed={selected} onClick={() => setSelectedDate(date)} className="col-span-3 grid min-h-8 min-w-0 w-full grid-cols-subgrid items-center gap-2 text-left disabled:cursor-default">
                  {dateContent}
                  {progressBar}
                  <span className="text-right text-xs font-semibold tabular-nums text-slate-600">{hours(minutes)}</span>
                </button>
                {canManuallyEditDate && <button type="button" aria-label={`Edit manual time for ${date}`} title="Add or edit manual time" onClick={() => startManualEdit(date)} className="inline-flex size-7 items-center justify-center rounded text-slate-400 transition hover:bg-white hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Pencil size={13} /></button>}
                {!canManuallyEditDate && isFuture && <span aria-label="Upcoming day" title="Upcoming day" className="inline-flex size-7 items-center justify-center text-slate-300"><Hourglass size={13} /></span>}
                {!canManuallyEditDate && date === today && <span aria-label="Today's hours come from tracking" title="Today's hours come from tracking" className="inline-flex size-7 items-center justify-center text-primary"><Clock3 size={13} /></span>}
                {!canManuallyEditDate && date < today && !outsideRetention && <span aria-label="Manual editing unavailable" title="Manual editing unavailable" className="inline-flex size-7 items-center justify-center text-slate-300"><LockKeyhole size={13} /></span>}
                {!canManuallyEditDate && date < minDate && <span aria-label="Outside the manual editing period" title="Outside the manual editing period" className="inline-flex size-7 items-center justify-center text-slate-300"><LockKeyhole size={13} /></span>}
              </>}
            </div>;
          })}
        </div>
        <p className="mt-3 text-[10px] text-slate-400">Select a day to view its activity statistics and screenshot timeline.</p>
      </div>
    </div>}
    {!projectNotStarted && <WorkDiaryDayDetails entries={selectedEntries} manualMinutes={selectedManualMinutes} date={selectedDate} />}

    <p className="rounded-md border border-border bg-white px-4 py-3 text-[11px] leading-5 text-slate-500">Tracked time and screenshot evidence are saved with each team member's project work. The hourly activity graph is still a demo.</p>
  </div>;
}
