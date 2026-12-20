"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { EmptyState } from "@/components/shared/empty-state";

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarPage() {
  const [month, setMonth] = useState(() => { const today = new Date(); return new Date(today.getFullYear(), today.getMonth(), 1); });
  const [selectedDate, setSelectedDate] = useState(() => new Date().getDate());
  const cells = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(mondayOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  }, [month]);
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === month.getFullYear() && today.getMonth() === month.getMonth();

  function moveMonth(offset: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
    setSelectedDate(1);
  }

  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout
      icon={<CalendarDays size={18}/>}
      title="Calendar"
      description="Keep project milestones, meetings, and upcoming follow-ups in one shared view."
      rightPanelLabel="Selected date schedule"
      rightPanelBreakpoint="xl"
      leftPanel={<div>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Month view</p><h3 className="mt-1 font-heading text-xl font-bold text-slate-900">{monthNames[month.getMonth()]} {month.getFullYear()}</h3></div><div className="flex items-center gap-2"><button type="button" onClick={() => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(now.getDate()); }} className="h-9 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">Today</button><button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)} className="flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"><ChevronLeft size={16}/></button><button type="button" aria-label="Next month" onClick={() => moveMonth(1)} className="flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"><ChevronRight size={16}/></button></div></div>
        <div className="mt-6 grid grid-cols-7 border-l border-t border-slate-100">{weekdays.map((day) => <div key={day} className="border-b border-r border-slate-100 bg-slate-50 px-1 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:py-3">{day}</div>)}{cells.map((day, index) => <button key={`${day ?? "blank"}-${index}`} type="button" disabled={!day} onClick={() => day && setSelectedDate(day)} className={`min-h-14 border-b border-r border-slate-100 p-1.5 text-left text-xs transition sm:min-h-20 sm:p-2 ${!day ? "cursor-default bg-slate-50/50" : selectedDate === day ? "bg-blue-50/70" : "bg-white hover:bg-slate-50"}`}><span className={`inline-flex size-7 items-center justify-center rounded-full ${day === selectedDate ? "bg-primary font-bold text-white" : day && isCurrentMonth && day === today.getDate() ? "border border-blue-200 font-bold text-primary" : "text-slate-600"}`}>{day ?? ""}</span></button>)}</div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-400"><span className="size-2 rounded-full bg-primary"/>Selected date: {monthNames[month.getMonth()]} {selectedDate}, {month.getFullYear()}</div>
      </div>}
      rightPanel={<div><div className="mb-4 border-b border-slate-100 pb-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Schedule</p><h3 className="mt-1 font-heading text-base font-bold text-slate-900">{monthNames[month.getMonth()]} {selectedDate}</h3></div><EmptyState icon={CalendarDays} title="Nothing scheduled" description="Meetings, milestones, and follow-ups for this date will appear here when scheduling is connected."/></div>}
    />
    <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Calendar navigation is ready. Events and reminders will appear after calendar data is connected.</p>
  </div>;
}
