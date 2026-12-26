"use client";

import { CalendarDays, CheckSquare2, Clock3, Flag, Repeat2, StickyNote } from "lucide-react";
import { RecordStatusSelect } from "@/components/ui/record-status-select";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { sanitizeRichHtml } from "@/components/cms/rich-content-editor";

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
  if (!todo) return <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select a todo to preview its details.</div>;

  const { data } = todo;
  return <div className="min-w-0 space-y-6">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><CheckSquare2 size={18} /></span>
      <div className="min-w-0 flex-1">
        <h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{todo.title}</h2>
      </div>
    </div>

    <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Status</p><p className="mt-1 text-xs text-slate-500">Todo progress</p></div>
      {canChangeStatus && onStatusChange ? <RecordStatusSelect value={todo.status} options={["Open", "Done"]} label={`Status for ${todo.title}`} onChange={(status) => void onStatusChange(status)} /> : <span className="text-xs font-semibold text-slate-700">{todo.status}</span>}
    </div>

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
