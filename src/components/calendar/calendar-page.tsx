"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { banglaDate, banglaNumber, dateKey } from "./calendar-dates";

type HijriDay = { day: string; month: string; year: string };
type Holiday = { date: string; name: string };
type CalendarData = {
  hijri: Record<string, HijriDay>;
  holidays: Holiday[];
  hijriAvailable: boolean;
  holidaysAvailable: boolean;
  nextYearAvailable: boolean;
};
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const formatDate = (key: string) => new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(key + "T00:00:00Z"));

export function CalendarPage() {
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const [selected, setSelected] = useState(() => new Date().getDate());
  const [data, setData] = useState<CalendarData | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const year = month.getFullYear();
  const monthNumber = month.getMonth() + 1;
  const today = new Date();
  const todayKey = dateKey(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const selectedKey = dateKey(year, monthNumber, selected);

  useEffect(() => {
    const controller = new AbortController();
    dashboardFetch(`/api/calendar?year=${year}&month=${monthNumber}`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error("Calendar unavailable"); return response.json() as Promise<CalendarData>; })
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [year, monthNumber, retry]);

  function changeMonth(next: Date, day = 1) {
    if (next.getFullYear() === year && next.getMonth() + 1 === monthNumber) {
      setSelected(day);
      return;
    }
    setData(null);
    setError(false);
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    setSelected(day);
  }
  function refresh() { setData(null); setError(false); setRetry(n => n + 1); }
  const cells = (() => {
    const offset = (new Date(year, monthNumber - 1, 1).getDay() + 6) % 7;
    const count = new Date(year, monthNumber, 0).getDate();
    return [...Array<null>(offset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  })();
  const holidayMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const holiday of data?.holidays ?? []) map.set(holiday.date, [...(map.get(holiday.date) ?? []), holiday.name]);
    return map;
  }, [data]);
  const currentMonth = year === today.getFullYear() && monthNumber === today.getMonth() + 1;
  const upcomingStart = currentMonth ? todayKey : dateKey(year, monthNumber, 1);
  const upcoming = (data?.holidays ?? []).filter(h => h.date >= upcomingStart).slice(0, 6);
  const selectedBangla = banglaDate(year, monthNumber, selected);
  const selectedHijri = data?.hijri[selectedKey];

  return <WorkspacePageLayout
    icon={<CalendarDays size={18}/>}
    title="Calendar"
    description="Gregorian, Hijri and Bangla dates with Bangladesh public holidays."
    rightPanelLabel="Upcoming holidays"
    rightPanelBreakpoint="xl"
    leftPanel={<div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Month view</p>
          <h2 className="mt-1 font-heading text-xl font-bold text-slate-900">{months[monthNumber - 1]} {year}</h2></div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { const now = new Date(); changeMonth(now, now.getDate()); }} className="h-9 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">Today</button>
          <button type="button" aria-label="Previous month" onClick={() => changeMonth(new Date(year, monthNumber - 2, 1))} className="flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"><ChevronLeft size={16}/></button>
          <button type="button" aria-label="Next month" onClick={() => changeMonth(new Date(year, monthNumber, 1))} className="flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"><ChevronRight size={16}/></button>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold">English</span>
        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700">H · Hijri</span>
        <span lang="bn" className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">বাংলা</span>
        <span className="flex items-center gap-1.5 px-2"><span className="size-2 rounded-full bg-rose-500"/>Holiday</span>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
        {weekdays.map(day => <div key={day} className="bg-slate-50 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">{day}</div>)}
        {cells.map((day, i) => {
          if (!day) return <div key={`blank-${i}`} className="bg-slate-50"/>;
          const key = dateKey(year, monthNumber, day);
          const bn = banglaDate(year, monthNumber, day);
          const hi = data?.hijri[key];
          const names = holidayMap.get(key);
          return <button key={key} type="button" aria-pressed={selected === day}
            aria-label={`${formatDate(key)}, ${bn.day} ${bn.month}${hi ? `, ${hi.day} ${hi.month}` : ""}${names ? `, ${names.join(", ")}` : ""}`}
            onClick={() => setSelected(day)}
            className={`relative min-h-14 min-w-0 p-1.5 text-left transition focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary sm:min-h-16 sm:p-2.5 ${selected === day ? "bg-blue-50" : names ? "bg-rose-50/70 hover:bg-rose-50" : "bg-white hover:bg-slate-50"}`}>
            <span className="flex items-start justify-between gap-0.5">
              <span className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold sm:size-7 sm:text-base ${selected === day ? "bg-primary text-white" : key === todayKey ? "ring-1 ring-blue-300 text-primary" : "text-slate-900"}`}>{day}</span>
              <span className="pt-0.5 text-[10px] font-medium text-indigo-600 sm:text-xs" title="Hijri day">{hi ? `H ${Number(hi.day)}` : "—"}</span>
            </span>
            <span className="mt-0.5 flex items-center justify-between gap-1">
              {names ? <span className="size-1.5 shrink-0 rounded-full bg-rose-500"/> : <span/>}
              <span lang="bn" title="Bangla day" className="text-[11px] font-medium text-emerald-700">{banglaNumber(bn.day)}</span>
            </span>
          </button>;
        })}
      </div>
      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <p className="text-xs font-semibold text-slate-500">Selected date</p>
        <p className="mt-1 font-semibold text-slate-900">{formatDate(selectedKey)}</p>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
          <p>Hijri · {selectedHijri ? `${Number(selectedHijri.day)} ${selectedHijri.month} ${selectedHijri.year} AH` : "Unavailable"}</p>
          <p lang="bn">বাংলা · {banglaNumber(selectedBangla.day)} {selectedBangla.month} {banglaNumber(selectedBangla.year)}</p>
        </div>
        {holidayMap.get(selectedKey)?.map(name => <p key={name} className="mt-2 text-sm font-medium text-rose-700">{name}</p>)}
      </div>
      <p className="mt-3 text-xs text-slate-500">Hijri dates and religious holidays may vary with local moon sighting.</p>
    </div>}
    rightPanel={<div>
      <div className="mb-4 flex items-start justify-between gap-2 border-b border-slate-100 pb-4">
        <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Bangladesh</p>
          <h2 className="mt-1 font-heading text-base font-bold text-slate-900">Upcoming holidays</h2></div>
        <button type="button" onClick={refresh} aria-label="Refresh calendar data" className="flex size-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50"><RefreshCw size={14}/></button>
      </div>
      {!data && !error && <p className="text-sm text-slate-500" role="status">Loading holidays…</p>}
      {(error || (data && !data.holidaysAvailable)) && <p className="text-sm text-slate-600" role="status">Holiday service unavailable. Use refresh to retry.</p>}
      {data?.holidaysAvailable && !upcoming.length && <p className="text-sm text-slate-500">No upcoming holidays returned for this period.</p>}
      <ul className="space-y-2">{upcoming.map(h => <li key={h.date + h.name}>
        <button type="button" onClick={() => {
          const [y, m, d] = h.date.split("-").map(Number);
          if (y === year && m === monthNumber) setSelected(d);
          else changeMonth(new Date(y, m - 1, 1), d);
        }} className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-left transition hover:border-blue-200 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-primary">
          <span className="text-xs font-semibold text-primary">{formatDate(h.date)}</span>
          <span className="mt-0.5 block text-sm font-semibold text-slate-800">{h.name}</span>
        </button>
      </li>)}</ul>
      {data && !data.nextYearAvailable && <p className="mt-3 text-xs text-slate-500">Next year’s holidays could not be loaded.</p>}
      {data && !data.hijriAvailable && <p className="mt-3 text-xs text-slate-500">Hijri service unavailable. Refresh to retry.</p>}
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">Holiday dates are supplied by World Public Holidays. Confirm religious holidays with official local announcements.</p>
    </div>}
  />;
}
