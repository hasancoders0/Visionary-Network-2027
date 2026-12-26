"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSystemPreferences } from "@/components/settings/system-preferences";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

type CalendarDatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  required?: boolean;
  className?: string;
  placeholder?: string;
  ariaLabel?: string;
  openOnMount?: boolean;
  popoverPlacement?: "top" | "bottom";
};

const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const pad = (value: number) => String(value).padStart(2, "0");
const dateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]) ? date : null;
}

function formatDate(value: string, format: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match && parseDate(value) ? format.replace("YYYY", match[1]).replace("MM", match[2]).replace("DD", match[3]) : "";
}

export function CalendarDatePicker({ value, onChange, min, required = false, className = "h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10", placeholder = "dd-Mmm-yyyy", ariaLabel = "Choose date", openOnMount = false, popoverPlacement = "bottom" }: CalendarDatePickerProps) {
  const { dateFormat } = useSystemPreferences();
  const [open, setOpen] = useState(openOnMount);
  const selectedDate = parseDate(value);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initial = selectedDate ?? new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });
  const rootRef = useRef<HTMLDivElement>(null);


useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const days = useMemo(() => {
    const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const gridStart = new Date(firstDay.getFullYear(), firstDay.getMonth(), 1 - mondayOffset);
    return Array.from({ length: 42 }, (_, index) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index));
  }, [visibleMonth]);

  function showCalendar() {
    const date = parseDate(value) ?? new Date();
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setOpen(true);
  }

  function changeMonth(offset: number) {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  function selectDate(date: Date) {
    const key = dateKey(date);
    if (min && key < min) return;
    onChange(key);
    setOpen(false);
  }

  return <div ref={rootRef} className="relative mt-2">
    <input
      type="text"
      readOnly
      required={required}
      value={formatDate(value, dateFormat)}
      placeholder={placeholder === "dd-Mmm-yyyy" ? dateFormat : placeholder}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={showCalendar}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); showCalendar(); } }}
      className={`${className} cursor-pointer pr-11`}
    />
    <button type="button" aria-label={ariaLabel} aria-haspopup="dialog" aria-expanded={open} onClick={showCalendar} className="absolute right-0 top-0 inline-flex h-full w-9 items-center justify-center rounded-r-md text-slate-500 transition hover:bg-slate-50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
      <CalendarDays size={17} strokeWidth={1.8} />
    </button>

    {open && <div role="dialog" aria-label="Choose a date" className={`absolute left-0 z-50 w-[min(20rem,calc(100vw-2rem))] rounded-md border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10 ${popoverPlacement === "top" ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]"}`}>
      <div className="mb-4 flex items-center justify-between">
        <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month" className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"><ChevronLeft size={17} /></button>
        <p className="text-sm font-bold text-slate-900">{new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(visibleMonth)}</p>
        <button type="button" onClick={() => changeMonth(1)} aria-label="Next month" className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"><ChevronRight size={17} /></button>
      </div>
      <div className="grid grid-cols-7 text-center">
        {weekdays.map((day) => <span key={day} className="pb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{day}</span>)}
        {days.map((day) => {
          const key = dateKey(day);
          const isCurrentMonth = day.getMonth() === visibleMonth.getMonth();
          const isSelected = value === key;
          const isToday = dateKey(new Date()) === key;
          const isBeforeMinimum = Boolean(min && key < min);
          return <button
            key={key}
            type="button"
            disabled={isBeforeMinimum}
            aria-label={new Intl.DateTimeFormat("en-US", { dateStyle: "full" }).format(day)}
            aria-pressed={isSelected}
            onClick={() => selectDate(day)}
            className={`mx-auto my-0.5 flex size-9 items-center justify-center rounded-full text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isSelected ? "bg-primary font-bold text-white" : isToday ? "ring-1 ring-primary font-semibold text-primary" : isCurrentMonth ? "text-slate-800 hover:bg-blue-50 hover:text-primary" : "text-slate-300 hover:bg-slate-50"} ${isBeforeMinimum ? "cursor-not-allowed opacity-30" : ""}`}
          >{day.getDate()}</button>;
        })}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <button type="button" onClick={() => { onChange(""); setOpen(false); }} className="text-xs font-semibold text-slate-500 hover:text-slate-900" disabled={!value}>Clear</button>
        <button type="button" onClick={() => selectDate(new Date())} className="text-xs font-semibold text-primary hover:text-blue-700">Today</button>
      </div>
    </div>}
  </div>;
}
