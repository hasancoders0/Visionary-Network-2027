"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronDown, CircleDot, FileText, FolderKanban, UserRound } from "lucide-react";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";

const detailIcons: Record<string, typeof FileText> = {
  "Created": CalendarDays,
  "Created at": CalendarDays,
  "Next follow-up": CalendarDays,
  "Lead contact": UserRound,
  "Client contact": UserRound,
  "Project": FolderKanban,
};

export function WorkspaceRecordPreview({ record, kind, details, canChangeStatus = false, statusOptions = [], onStatusChange }: { record?: WorkspaceRecord; kind: string; details: { label: string; value?: string }[]; canChangeStatus?: boolean; statusOptions?: string[]; onStatusChange?: (status: string) => void | Promise<void> }) {
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  if (!record) return <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select a {kind.toLowerCase()} to preview its details.</div>;

  return <div className="min-w-0 space-y-6">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><FileText size={18} /></span>
      <div className="min-w-0 flex-1"><h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{record.title}</h2></div>
    </div>
    <section className={`rounded-lg border p-3.5 ${record.status.toLowerCase().includes("closed") || record.status.toLowerCase() === "paid" ? "border-emerald-200 bg-emerald-50/60" : "border-blue-200 bg-blue-50/50"}`}>
      <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">{kind} status</p><p className="mt-1 text-xs text-slate-500">Update this record’s progress.</p></div><span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-700">{record.status}</span></div>
      {canChangeStatus && onStatusChange ? <>
        <button type="button" aria-expanded={statusMenuOpen} aria-controls="record-status-options" onClick={() => setStatusMenuOpen((open) => !open)} className="mt-3 flex h-10 w-full items-center justify-between rounded-md border border-white/80 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"><span className="flex items-center gap-2"><CircleDot size={15} className="text-primary"/>Change status</span><ChevronDown size={15} className={`text-slate-400 transition-transform ${statusMenuOpen ? "rotate-180" : ""}`} /></button>
        {statusMenuOpen && <div id="record-status-options" className="mt-2 space-y-1">{statusOptions.map((status) => { const selected = record.status.toLowerCase() === status.toLowerCase(); return <button key={status} type="button" aria-pressed={selected} onClick={() => { if (!selected) void onStatusChange(status); setStatusMenuOpen(false); }} className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-xs font-semibold transition ${selected ? "bg-white text-primary ring-1 ring-blue-200" : "text-slate-700 hover:bg-white"}`}><span>{status}</span>{selected && <Check size={14} className="text-primary"/>}</button>; })}</div>}
      </> : <p className="mt-3 text-xs text-slate-500">Status changes are restricted for this account.</p>}
    </section>
    <div className="grid grid-cols-1 gap-y-4">{details.filter((detail) => Boolean(detail.value)).map(({ label, value }) => {
      const Icon = detailIcons[label] ?? CircleDot;
      return <div key={label} className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 flex min-w-0 items-center gap-2 break-words text-sm font-semibold text-slate-800"><Icon size={14} className="shrink-0 text-slate-400" />{value}</p></div>;
    })}</div>
  </div>;
}
