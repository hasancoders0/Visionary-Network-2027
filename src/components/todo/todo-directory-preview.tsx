"use client";

import { CalendarDays, Check, CheckSquare2, ChevronDown, Circle, Clock3, Flag, Repeat2, StickyNote } from "lucide-react";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { useState } from "react";

function TodoDetail({ label, value, icon: Icon }: { label: string; value: string; icon?: typeof Clock3 }) {
  return <div className="min-w-0">
    <p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p>
    <p className="mt-1.5 flex min-w-0 items-center gap-2 break-words text-sm font-semibold text-slate-800">{Icon && <Icon size={14} className="shrink-0 text-slate-400" />}{value}</p>
  </div>;
}

function formatTodoDate(value: string, withTime = false) {
  if (!value) return "";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", withTime || !dateOnly ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(date);
}

function labelForReminder(value: string) {
  return ({ "later-today": "Later Today", tomorrow: "Tomorrow", "next-week": "Next Week", "pick-date-time": "Custom" } as Record<string, string>)[value] ?? "";
}

function labelForRepeat(value: string) {
  return ({ none: "Does not repeat", daily: "Daily", weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" } as Record<string, string>)[value] ?? value;
}

export function TodoDirectoryPreview({ todo, canChangeStatus = false, onStatusChange }: { todo?: WorkspaceRecord; canChangeStatus?: boolean; onStatusChange?: (status: string) => void | Promise<void> }) {
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  if (!todo) return <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select a todo to preview its details.</div>;

  const { data } = todo;
  const isDone = todo.status.toLowerCase() === "done";
  return <div className="min-w-0 space-y-6">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><CheckSquare2 size={18} /></span>
      <div className="min-w-0 flex-1">
        <h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{todo.title}</h2>
      </div>
    </div>

    <section className={`rounded-lg border p-3.5 ${isDone ? "border-emerald-200 bg-emerald-50/60" : "border-blue-200 bg-blue-50/50"}`}>
      <div className="flex items-center justify-between gap-3">
        <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">Todo status</p><p className="mt-1 text-xs text-slate-500">Keep this reminder up to date.</p></div>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${isDone ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>{todo.status}</span>
      </div>
      {canChangeStatus && onStatusChange ? <>
        <button type="button" aria-expanded={statusMenuOpen} aria-controls="todo-status-options" onClick={() => setStatusMenuOpen((open) => !open)} className="mt-3 flex h-10 w-full items-center justify-between rounded-md border border-white/80 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"><span className="flex items-center gap-2">{isDone ? <CheckSquare2 size={15} className="text-emerald-600" /> : <Circle size={15} className="text-primary" />}{isDone ? "Update status" : "Change status"}</span><ChevronDown size={15} className={`text-slate-400 transition-transform ${statusMenuOpen ? "rotate-180" : ""}`} /></button>
        {statusMenuOpen && <div id="todo-status-options" className="mt-2 grid grid-cols-2 gap-2">
          {[{ value: "Open", caption: "Still to do" }, { value: "Done", caption: "Completed" }].map((option) => {
            const selected = todo.status.toLowerCase() === option.value.toLowerCase();
            return <button key={option.value} type="button" aria-pressed={selected} onClick={() => { if (!selected) void onStatusChange(option.value); setStatusMenuOpen(false); }} className={`flex min-w-0 items-center gap-2 rounded-md border p-2 text-left transition ${selected ? option.value === "Done" ? "border-emerald-300 bg-white ring-2 ring-emerald-100" : "border-blue-300 bg-white ring-2 ring-blue-100" : "border-white bg-white/70 hover:border-slate-200 hover:bg-white"}`}>
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${option.value === "Done" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"}`}>{option.value === "Done" ? <Check size={14} /> : <Circle size={13} />}</span>
              <span className="min-w-0"><span className="block text-xs font-semibold text-slate-800">{option.value}</span><span className="block truncate text-[10px] text-slate-500">{option.caption}</span></span>
              {selected && <Check size={13} className="ml-auto shrink-0 text-primary" />}
            </button>;
          })}
        </div>}
      </> : <p className="mt-3 text-xs text-slate-500">Status changes are restricted for this account.</p>}
    </section>

    <div className="grid grid-cols-1 gap-y-4">
      <TodoDetail label="Priority" value={data.priority || "Normal"} icon={Flag} />
      <TodoDetail label="Due at" value={data.dueDate ? formatTodoDate(data.dueDate) : "No due date"} icon={CalendarDays} />
      <TodoDetail label="Remind Me" value={data.reminder ? [labelForReminder(data.remindMe ?? ""), formatTodoDate(data.reminder, true)].filter(Boolean).join(" · ") : "No reminder"} icon={Clock3} />
      <TodoDetail label="Repeat" value={labelForRepeat(data.repeat ?? "none")} icon={Repeat2} />
    </div>

    <div className="border-t border-slate-200 pt-5">
      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900"><StickyNote size={15} className="text-slate-500" />Notes</h3>
      {data.notes ? <div className="prose prose-sm mt-3 max-w-none break-words text-slate-700" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(data.notes) }} /> : <p className="mt-3 text-sm text-slate-400">No note added.</p>}
    </div>
    <TodoDetail label="Created" value={formatTodoDate(todo.createdAt, true)} icon={CalendarDays} />
  </div>;
}
