"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { WorkDiaryEntry } from "@/components/work-diary/types";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (value: number) => String(value).padStart(2, "0");
const keyFor = (date: Date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const monthStart = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
const monthLabel = (date: Date) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
const mondayFor = (date: Date) => {
  const mondayOffset = (date.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - mondayOffset));
};

export function WorkDiaryCalendar({ minDate, maxDate, selectedDate, onSelect, entries }: {
  minDate: string;
  maxDate: string;
  selectedDate: string;
  onSelect: (date: string) => void;
  entries: WorkDiaryEntry[];
}) {
  const selectedWeekStart = selectedDate ? mondayFor(new Date(`${selectedDate}T00:00:00Z`)) : null;
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = selectedDate ? new Date(`${selectedDate}T00:00:00Z`) : new Date(`${maxDate}T00:00:00Z`);
    return monthStart(date);
  });
  const [previousSelection, setPreviousSelection] = useState(selectedDate);
  if (selectedDate !== previousSelection) {
    setPreviousSelection(selectedDate);
    if (selectedDate) setVisibleMonth(monthStart(new Date(selectedDate + "T00:00:00Z")));
  }
  const days = useMemo(() => {
    const first = monthStart(visibleMonth);
    const offset = (first.getUTCDay() + 6) % 7;
    const start = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1 - offset));
    return Array.from({ length: 42 }, (_, index) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + index)));
  }, [visibleMonth]);
  const entriesByDate = useMemo(() => new Map(entries.map((entry) => [entry.date, entry])), [entries]);
  const minMonth = monthStart(new Date(`${minDate}T00:00:00Z`));
  const maxMonth = monthStart(new Date(`${maxDate}T00:00:00Z`));
  const canPrevious = visibleMonth.getTime() > minMonth.getTime();
  const canNext = visibleMonth.getTime() < maxMonth.getTime();

  return <div className="w-full max-w-[19rem] rounded-md border border-slate-200 bg-white p-4">
    <div className="mb-3 flex items-center justify-between">
      <button type="button" aria-label="Previous month" disabled={!canPrevious} onClick={() => setVisibleMonth((month) => monthStart(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1))))} className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"><ChevronLeft size={17} /></button>
      <h3 className="text-sm font-bold text-slate-900">{monthLabel(visibleMonth)}</h3>
      <button type="button" aria-label="Next month" disabled={!canNext} onClick={() => setVisibleMonth((month) => monthStart(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1))))} className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"><ChevronRight size={17} /></button>
    </div>
    <div className="grid grid-cols-7 text-center">
      {weekdays.map((day) => <span key={day} className="pb-2 text-[9px] font-semibold uppercase tracking-wide text-slate-400">{day}</span>)}
      {days.map((day) => {
        const key = keyFor(day);
        const inRange = key >= minDate && key <= maxDate;
        const inMonth = day.getUTCMonth() === visibleMonth.getUTCMonth();
        const inSelectedWeek = Boolean(selectedWeekStart && day >= selectedWeekStart && day < new Date(selectedWeekStart.getTime() + 7 * 86_400_000));
        const isSelected = key === selectedDate;
        const isToday = key === maxDate;
        const entry = entriesByDate.get(key);
        const tracked = (entry?.workedMinutes ?? 0) > 0;
        const manual = (entry?.manualMinutes ?? 0) > 0;
        const overtime = (entry?.workedMinutes ?? 0) + (entry?.manualMinutes ?? 0) > 8 * 60;
        return <button
          key={key}
          type="button"
          disabled={!inRange}
          aria-label={`${new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" }).format(day)}${tracked ? ", work tracked" : ""}`}
          aria-pressed={isSelected}
          onClick={() => onSelect(key)}
          className={`relative mx-auto my-0.5 flex size-9 items-center justify-center rounded-full text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isSelected ? "bg-primary font-bold text-white" : inSelectedWeek && inRange ? "bg-blue-50 font-semibold text-primary" : isToday ? "ring-1 ring-primary text-primary" : inMonth ? "text-slate-700 hover:bg-slate-100" : "text-slate-300"} ${inRange ? "cursor-pointer" : "cursor-not-allowed opacity-25"}`}
        >{day.getUTCDate()}<span aria-hidden="true" className="absolute -bottom-0.5 flex items-center gap-0.5">{tracked && <span className={`size-1 rounded-full ${isSelected ? "bg-white" : "bg-emerald-500"}`} />}{manual && <span className={`size-1 rounded-full ${isSelected ? "bg-white/70" : "bg-blue-500"}`} />}{overtime && <span className={`size-1 rounded-full ${isSelected ? "bg-rose-200" : "bg-rose-500"}`} />}</span></button>;
      })}
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-[10px] text-slate-500">
      <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-emerald-500" />Tracked</span>
      <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-blue-500" />Manual</span>
      <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-rose-500" />Overtime</span>
      <span className="ml-auto">{new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${minDate}T00:00:00Z`))}–{new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${maxDate}T00:00:00Z`))}</span>
    </div>
  </div>;
}
