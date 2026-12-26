"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Clock3, Hourglass, LockKeyhole, Pencil, X } from "lucide-react";
import { WorkDiaryCalendar } from "@/components/work-diary/work-diary-calendar";
import { WorkDiaryDayDetails } from "@/components/work-diary/work-diary-day-details";
import type { WorkDiaryEntry, WorkDiaryMemberSummary } from "@/components/work-diary/types";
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

function hours(seconds: number) {
  const minutes = Math.floor(Math.max(0, seconds) / 60);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

function rangeLabel(dates: string[]) {
  if (!dates.length) return "Selected week";
  const first = new Date(`${dates[0]}T00:00:00Z`);
  const last = new Date(`${dates[dates.length - 1]}T00:00:00Z`);
  const month = (date: Date) => new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date);
  return first.getUTCMonth() === last.getUTCMonth() ? `${month(first)} ${first.getUTCDate()}–${last.getUTCDate()}, ${last.getUTCFullYear()}` : `${month(first)} ${first.getUTCDate()} – ${month(last)} ${last.getUTCDate()}, ${last.getUTCFullYear()}`;
}

function WorkerDiary({ member, entries, today, retentionStart, projectStartDate, dailyLimitHours, canEditManual, initialManualMinutesByDate, onSaveManual, onDateChange, embedded = false }: { member: WorkDiaryMemberSummary; entries: WorkDiaryEntry[]; today: string; retentionStart: string; projectStartDate?: string; dailyLimitHours: number; canEditManual: boolean; initialManualMinutesByDate: Record<string, number>; onSaveManual?: (userId: string, date: string, minutes: number) => Promise<void>; onDateChange?: (date: string) => void; embedded?: boolean }) {
  const [selectedDate, setSelectedDate] = useState(today);
  const [manualMinutesByDate, setManualMinutesByDate] = useState(initialManualMinutesByDate);
  const [editingDate, setEditingDate] = useState("");
  const [manualHoursDraft, setManualHoursDraft] = useState("");
  const [manualSaveError, setManualSaveError] = useState("");
  const [savingManual, setSavingManual] = useState(false);
  const [manualSource, setManualSource] = useState(initialManualMinutesByDate);
  if (manualSource !== initialManualMinutesByDate) { setManualSource(initialManualMinutesByDate); setManualMinutesByDate(initialManualMinutesByDate); }
  const week = useMemo(() => weekDates(selectedDate), [selectedDate]);
  const memberEntries = useMemo(() => entries.filter((entry) => entry.employeeId === member.userId), [entries, member.userId]);
  const entriesByDate = useMemo(() => groupWorkDiaryEntriesByDate(memberEntries), [memberEntries]);
  const recordsByDate = useMemo(() => {
    const records = new Map<string, WorkDiaryEntry>();
    for (const [date, dayEntries] of entriesByDate) records.set(date, aggregateWorkDiaryEntries(date, dayEntries, manualMinutesByDate[date] ?? 0));
    for (const [date, minutes] of Object.entries(manualMinutesByDate)) if (!records.has(date)) records.set(date, aggregateWorkDiaryEntries(date, [], minutes));
    return records;
  }, [entriesByDate, manualMinutesByDate]);
  const calendarEntries = useMemo(() => Array.from(recordsByDate.values()), [recordsByDate]);
  const selectedWeekMinutes = week.reduce((total, date) => total + (recordsByDate.get(date)?.workedMinutes ?? 0) + (recordsByDate.get(date)?.manualMinutes ?? 0), 0);
  const selectedEntries = entriesByDate.get(selectedDate) ?? [];
  const selectedManualMinutes = manualMinutesByDate[selectedDate] ?? 0;
  const projectNotStarted = Boolean(projectStartDate && projectStartDate > today);
  function selectDate(date: string) {
    setSelectedDate(date);
    onDateChange?.(date);
  }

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
      await onSaveManual?.(member.userId, date, minutes);
      setManualMinutesByDate((current) => ({ ...current, [date]: minutes }));
      setEditingDate("");
    } catch (error) {
      setManualSaveError(error instanceof Error ? error.message : "Could not save manual time.");
    } finally {
      setSavingManual(false);
    }
  }

  return <div className={`work-diary-layout min-w-0 ${embedded ? "" : "border-t border-slate-100 px-3 py-4 sm:px-4 sm:py-5"}`}>
    {projectNotStarted ? <p className="rounded-md bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">The project has not started yet.</p> : <>
      <div className="work-diary-overview">
      <WorkDiaryCalendar minDate={retentionStart} maxDate={today} selectedDate={selectedDate} onSelect={selectDate} entries={calendarEntries} />
      <div className="min-w-0">
        <p className="mb-2 text-xs font-semibold text-slate-600">{member.name}’s diary</p>
        <div className="flex items-baseline justify-between gap-3 border-b border-slate-200 pb-3"><h3 className="text-sm font-bold text-slate-900">{rangeLabel(week)}</h3><p className="text-xs font-semibold tabular-nums text-slate-500">{hours(selectedWeekMinutes * 60)}</p></div>
        {manualSaveError && <p role="alert" className="my-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{manualSaveError}</p>}
        <div className="divide-y divide-slate-100">
          {week.map((date) => {
            const trackedMinutes = recordsByDate.get(date)?.workedMinutes ?? 0;
            const manualMinutes = recordsByDate.get(date)?.manualMinutes ?? 0;
            const minutes = trackedMinutes + manualMinutes;
            const limitMinutes = dailyLimitHours * 60;
            const scaleMinutes = Math.max(limitMinutes, minutes, 1);
            const regularTracked = Math.min(trackedMinutes, limitMinutes);
            const regularManual = Math.min(manualMinutes, Math.max(0, limitMinutes - regularTracked));
            const overtimeMinutes = Math.max(0, minutes - limitMinutes);
            const day = new Date(`${date}T00:00:00Z`);
            const dayName = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(day);
            const isFuture = date > today;
            const outsideRetention = date < retentionStart;
            const selected = date === selectedDate;
            const canEditDate = canEditManual && date < today && !outsideRetention;
            const isEditing = editingDate === date;
            const dateContent = <span className="min-w-0"><span className="block truncate text-xs font-semibold text-slate-800">{day.getUTCDate()} {dayName}</span></span>;
            const progressBar = <span className="relative h-2 overflow-hidden rounded-full bg-slate-100"><span className="absolute inset-y-0 left-0 bg-emerald-500" style={{ width: `${regularTracked / scaleMinutes * 100}%` }} />{regularManual > 0 && <span className="absolute inset-y-0 bg-blue-500" style={{ left: `${regularTracked / scaleMinutes * 100}%`, width: `${regularManual / scaleMinutes * 100}%` }} />}{overtimeMinutes > 0 && <span className="absolute inset-y-0 right-0 bg-rose-500" style={{ width: `${overtimeMinutes / scaleMinutes * 100}%` }} />}</span>;
            return <div key={date} className={`grid items-center gap-2 px-1 py-2 grid-cols-[minmax(6.5rem,8rem)_minmax(0,1fr)_5.5rem_3.5rem] sm:grid-cols-[minmax(8rem,9rem)_minmax(0,1fr)_5.5rem_3.5rem] ${selected ? "bg-blue-50/50" : ""}`}>
              {isEditing ? <>
                {dateContent}{progressBar}
                <label className="sr-only" htmlFor={`manual-hours-${member.userId}-${date}`}>Manual hours for {date}</label>
                <input id={`manual-hours-${member.userId}-${date}`} autoFocus type="number" min="0" max="24" step="0.25" value={manualHoursDraft} onChange={(event) => setManualHoursDraft(event.target.value)} className="h-8 w-full rounded-md border border-slate-200 px-2 text-xs tabular-nums outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" />
                <div className="flex items-center justify-end gap-0.5"><button type="button" disabled={!Number.isFinite(Number(manualHoursDraft)) || Number(manualHoursDraft) < 0 || Number(manualHoursDraft) > 24 || savingManual} onClick={() => void saveManualEdit(date)} aria-label={`Save manual time for ${date}`} title="Save" className="inline-flex size-6 items-center justify-center rounded text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"><Check size={14} /></button><button type="button" onClick={() => setEditingDate("")} aria-label="Cancel manual time edit" title="Cancel" className="inline-flex size-6 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={14} /></button></div>
              </> : <>
                <button type="button" disabled={isFuture || outsideRetention} aria-pressed={selected} onClick={() => selectDate(date)} className="col-span-3 grid min-h-8 min-w-0 w-full grid-cols-subgrid items-center gap-2 text-left disabled:cursor-default">{dateContent}{progressBar}<span className="text-right text-xs font-semibold tabular-nums text-slate-600">{hours(minutes * 60)}</span></button>
                {canEditDate && <button type="button" aria-label={`Edit manual time for ${date}`} title="Add or edit manual time" onClick={() => startManualEdit(date)} className="inline-flex size-7 items-center justify-center rounded text-slate-400 transition hover:bg-white hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Pencil size={13} /></button>}
                {!canEditDate && isFuture && <span aria-label="Upcoming day" title="Upcoming day" className="inline-flex size-7 items-center justify-center text-slate-300"><Hourglass size={13} /></span>}
                {!canEditDate && date === today && <span aria-label="Today's tracked time" title="Today's tracked time" className="inline-flex size-7 items-center justify-center text-primary"><Clock3 size={13} /></span>}
                {!canEditDate && !isFuture && date !== today && <span aria-label="Manual editing unavailable" title="Manual editing unavailable" className="inline-flex size-7 items-center justify-center text-slate-300"><LockKeyhole size={13} /></span>}
              </>}
            </div>;
          })}
        </div>
        <p className="mt-3 text-[10px] text-slate-400">Select a day to view this worker’s screenshot timeline.</p>
      </div>
      </div>
      <div className="min-w-0"><WorkDiaryDayDetails entries={selectedEntries} manualMinutes={selectedManualMinutes} date={selectedDate} /></div>
    </>}
  </div>;
}

function SummaryMetric({ label, seconds }: { label: string; seconds: number }) {
  return <div className="min-w-0"><p className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500"><Clock3 size={12} className="text-primary" />{label}</p><p className="mt-1 text-base font-bold tabular-nums text-slate-950">{hours(seconds)}</p></div>;
}

export function WorkDiary({ entries, members = [], manualMinutesByWorkerAndDate = {}, projectStartDate, dailyLimitHours = 8, weeklyLimitHours = 52, canEditManual = false, onSaveManual, onDateChange, singleMember = false, contextLabel = "Project work" }: {
  entries: WorkDiaryEntry[];
  members?: WorkDiaryMemberSummary[];
  manualMinutesByWorkerAndDate?: Record<string, Record<string, number>>;
  projectStartDate?: string;
  dailyLimitHours?: number;
  weeklyLimitHours?: number;
  canEditManual?: boolean;
  onSaveManual?: (userId: string, date: string, minutes: number) => Promise<void>;
  onDateChange?: (date: string) => void;
  singleMember?: boolean;
  contextLabel?: string;
}) {
  const today = bangladeshToday();
  const todayDate = new Date(`${today}T00:00:00Z`);
  // Current month plus previous month = two visible diary months.
  const retentionStart = makeDateKey(new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth() - 1, 1)));
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (singleMember && members[0]) return <WorkerDiary embedded member={members[0]} entries={entries} today={today} retentionStart={retentionStart} projectStartDate={projectStartDate} dailyLimitHours={dailyLimitHours} canEditManual={canEditManual} initialManualMinutesByDate={manualMinutesByWorkerAndDate[members[0].userId] ?? {}} onSaveManual={onSaveManual} onDateChange={onDateChange}/>;

  return <div className="space-y-5">
    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">{contextLabel}</p><div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1"><h2 className="font-heading text-lg font-bold text-slate-950">Work Diary</h2><span className="text-xs text-slate-500">{members.length} {members.length === 1 ? "worker" : "workers"}</span></div></div>
      <p className="text-[11px] text-slate-500">{dailyLimitHours} hr daily limit per employee <span className="px-1.5 text-slate-300">·</span> {weeklyLimitHours} hr weekly limit per employee</p>
    </div>
    {members.length === 0 ? <p className="rounded-md bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No tracked worker time has been recorded for this project yet.</p> : <div className="overflow-hidden rounded-md border border-slate-200 bg-white divide-y divide-slate-200">
          {members.map((member) => {
        const open = expandedId === null ? member.userId === members[0]?.userId : expandedId === member.userId;
        return <section key={member.userId}>
          <button type="button" aria-expanded={open} onClick={() => setExpandedId(open ? "__none__" : member.userId)} className={`grid w-full min-w-0 grid-cols-2 gap-x-3 gap-y-3 px-3 py-4 text-left transition sm:grid-cols-[minmax(100px,1.1fr)_repeat(4,minmax(72px,1fr))_18px] sm:items-center sm:gap-x-3 sm:px-4 ${open ? "bg-blue-50/40" : "hover:bg-slate-50"}`}>
            <span className="col-span-2 flex items-center justify-between gap-2 truncate text-sm font-bold text-slate-900 sm:col-span-1">{member.name}<ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform sm:hidden ${open ? "rotate-180" : ""}`} /></span>
            <SummaryMetric label="Today" seconds={member.todaySeconds} />
            <SummaryMetric label="This week" seconds={member.thisWeekSeconds} />
            <SummaryMetric label="Last week" seconds={member.lastWeekSeconds} />
            <SummaryMetric label="Since start" seconds={member.totalWorkSeconds} />
            <ChevronDown size={17} className={`hidden text-slate-400 transition-transform sm:block ${open ? "rotate-180" : ""}`} />
          </button>
          {open && <WorkerDiary member={member} entries={entries} today={today} retentionStart={retentionStart} projectStartDate={projectStartDate} dailyLimitHours={dailyLimitHours} canEditManual={canEditManual} initialManualMinutesByDate={manualMinutesByWorkerAndDate[member.userId] ?? {}} onSaveManual={onSaveManual} onDateChange={onDateChange} />}
        </section>;
      })}
    </div>}
  </div>;
}
