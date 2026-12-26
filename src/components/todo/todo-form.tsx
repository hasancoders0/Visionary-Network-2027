"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { AlarmClock, ArrowDown, ArrowUp, CalendarDays, Check, CheckSquare2, ChevronDown, Circle, Clock3, Plus, Repeat2, Trash2, type LucideIcon } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { CalendarDatePicker } from "@/components/ui/calendar-date-picker";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { TodoDirectoryPreview } from "@/components/todo/todo-directory-preview";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import { loadWorkspaceRecords, saveWorkspaceRecords, type WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "block text-xs font-semibold text-slate-700";
const priorities = ["Low", "Normal", "High"] as const;
const dateTimeClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";
const priorityIcons = { Low: ArrowDown, Normal: Circle, High: ArrowUp };
const priorityColors = { Low: "text-slate-400", Normal: "text-blue-600", High: "text-amber-500" };
type TodoOption = { value: string; label: string; icon: LucideIcon; color?: string };

function TodoDropdown({ label, value, options, onChange, width = "w-52", selectedLabel, disabled = false }: { label: string; value: string; options: TodoOption[]; onChange: (value: string) => void; width?: string; selectedLabel?: string; disabled?: boolean }) {
  const selected = options.find((option) => option.value === value) ?? options[0];
  const SelectedIcon = selected.icon;
  return <details className="group relative">
    <summary aria-label={`${label}: ${selectedLabel ?? selected.label}`} aria-disabled={disabled} onClick={(event) => { if (disabled) event.preventDefault(); }} onKeyDown={(event) => { if (disabled) event.preventDefault(); }} className={`flex h-9 list-none items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition [&::-webkit-details-marker]:hidden ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-slate-50"}`}><SelectedIcon size={14} className={selected.color ?? "text-slate-500"} />{label}: {selectedLabel ?? selected.label}<ChevronDown size={13} className="text-slate-400" /></summary>
    <div className={`absolute left-0 top-[calc(100%+0.5rem)] z-40 ${width} rounded-md border border-slate-200 bg-white p-2 shadow-lg`}>
      <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      {options.map((option) => { const Icon = option.icon; return <button key={option.value} type="button" aria-pressed={value === option.value} onClick={(event) => { const details = event.currentTarget.closest("details"); onChange(option.value); details?.removeAttribute("open"); }} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"><Icon size={14} className={option.color ?? "text-slate-500"} /><span className="flex-1">{option.label}</span>{value === option.value && <Check size={13} className="text-primary" />}</button>; })}
    </div>
  </details>;
}

function localDateTimeValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function dateForDayOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function relativeReminderDate(option: string) {
  const date = new Date();
  if (option === "tomorrow") date.setDate(date.getDate() + 1);
  if (option === "next-week") date.setDate(date.getDate() + 7);
  if (option === "later-today") {
    const today = date.toDateString();
    date.setHours(date.getHours() + 1);
    if (date.toDateString() !== today) date.setHours(23, 59, 0, 0);
  }
  return date;
}

function resolvedReminder(option: string, pickDateTime: string) {
  if (option === "none") return "";
  if (option === "pick-date-time") return pickDateTime ? new Date(pickDateTime).toISOString() : "";
  if (pickDateTime) return new Date(pickDateTime).toISOString();
  return relativeReminderDate(option).toISOString();
}

function dateInputValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function formatPickerValue(value: string, includeTime = false) {
  if (!value) return "";
  const date = new Date(includeTime ? value : `${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", includeTime ? { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric", year: "numeric" }).format(date);
}

const subscribePreviewSession = (listener: () => void) => { window.addEventListener("storage", listener); return () => window.removeEventListener("storage", listener); };
const getPreviewSnapshot = () => JSON.stringify(getPreviewSession());

export function TodoForm({ todoId }: { todoId?: string }) {
  const router = useRouter();
  const dropdownToolbarRef = useRef<HTMLDivElement>(null);
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  const [sessionReady, setSessionReady] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<(typeof priorities)[number]>("Normal");
  const [remindMe, setRemindMe] = useState("none");
  const [reminderDateTime, setReminderDateTime] = useState("");
  const [dueAt, setDueAt] = useState("none");
  const [dueDate, setDueDate] = useState("");
  const [activeDatePicker, setActiveDatePicker] = useState<"reminder" | "due" | null>(null);
  const [repeat, setRepeat] = useState("none");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [existingTodo, setExistingTodo] = useState<WorkspaceRecord | null>(null);
  const [editLoaded, setEditLoaded] = useState(!todoId);
  const isDatabaseTodo = Boolean(existingTodo && !existingTodo.id.startsWith("todo-"));

  const hydrateTodo = useCallback((record: WorkspaceRecord) => {
    setExistingTodo(record);
    setTitle(record.title);
    setPriority(priorities.includes(record.data.priority as (typeof priorities)[number]) ? record.data.priority as (typeof priorities)[number] : "Normal");
    setDueDate(record.data.dueDate ?? "");
    setDueAt(record.data.dueAt ?? (record.data.dueDate ? "pick-date" : "none"));
    setReminderDateTime(record.data.reminder ? localDateTimeValue(new Date(record.data.reminder)) : "");
    setRemindMe(record.data.remindMe ?? (record.data.reminder ? "pick-date-time" : "none"));
    setRepeat(record.data.repeat ?? "none");
    setNotes(record.data.notes ?? "");
  }, []);


  useEffect(() => {
    if (!todoId) return;
    let cancelled = false;
    void dashboardFetch("/api/workspace-records/todo", { cache: "no-store" }).then(async (response) => {
      const result = await response.json() as { records?: WorkspaceRecord[]; viewerEmail?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load this todo.");
      const legacy = result.viewerEmail ? loadWorkspaceRecords("todo").find((item) => item.id === todoId && item.ownerEmail?.toLowerCase() === result.viewerEmail?.toLowerCase()) : undefined;
      const record = result.records?.find((item) => item.id === todoId) ?? legacy;
      if (!record) throw new Error("This todo could not be found in your list.");
      if (!cancelled) hydrateTodo(record);
    }).catch((error: unknown) => { if (!cancelled) setFormError(error instanceof Error ? error.message : "Could not load this todo."); }).finally(() => { if (!cancelled) setEditLoaded(true); });
    return () => { cancelled = true; };
  }, [todoId, hydrateTodo]);

  useEffect(() => {
    function closeDropdownsOutside(event: PointerEvent) {
      const toolbar = dropdownToolbarRef.current;
      if (!toolbar || !(event.target instanceof Node)) return;
      toolbar.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((dropdown) => {
        if (!dropdown.contains(event.target as Node)) dropdown.open = false;
      });
    }
    document.addEventListener("pointerdown", closeDropdownsOutside);
    return () => document.removeEventListener("pointerdown", closeDropdownsOutside);
  }, []);

  async function removeTodo() {
    if (!existingTodo || removing) return;
    setRemoving(true);
    setFormError("");
    try {
      if (existingTodo.id.startsWith("todo-")) {
        saveWorkspaceRecords("todo", loadWorkspaceRecords("todo").filter((item) => item.id !== existingTodo.id));
      } else {
        const response = await dashboardFetch("/api/workspace-records/todo", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: existingTodo.id }) });
        const result = await response.json() as { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not remove this todo.");
      }
      router.push("/todo");
      router.refresh();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not remove this todo.");
      setRemoving(false);
      setConfirmRemove(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (todoId && !existingTodo) { setFormError("This todo could not be loaded for editing."); return; }
    if (remindMe === "pick-date-time" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(reminderDateTime)) { setFormError("Choose a reminder date and time."); return; }
    if (dueAt === "pick-date" && !dueDate) { setFormError("Choose a due date."); return; }
    setFormError("");
    const reminder = resolvedReminder(remindMe, reminderDateTime);
    const resolvedDueDate = dueAt === "none" ? "" : dueAt === "pick-date" ? dueDate : dateInputValue(dateForDayOffset(dueAt === "today" ? 0 : dueAt === "tomorrow" ? 1 : 7));
    const data: Record<string, string> = {
      title: title.trim(),
      priority,
      dueDate: resolvedDueDate,
      reminder,
      remindMe,
      dueAt,
      repeat,
      notes: sanitizeRichHtml(notes),
    };
    const record: WorkspaceRecord = {
      id: existingTodo?.id ?? `todo-${crypto.randomUUID()}`,
      title: title.trim(),
      status: existingTodo?.status ?? "Open",
      data,
      createdAt: existingTodo?.createdAt ?? new Date().toISOString(),
      ownerEmail: existingTodo?.ownerEmail ?? session.email,
      createdByEmail: existingTodo?.createdByEmail ?? session.email,
    };
    try {
      const legacy = Boolean(todoId && record.id.startsWith("todo-"));
      const response = await dashboardFetch("/api/workspace-records/todo", { method: !todoId || legacy ? "POST" : "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: record.id, title: record.title, priority, dueDate: resolvedDueDate, reminder, notes: data.notes }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) { setFormError(result.error ?? "Could not save changes to this todo."); return; }
      if (legacy) saveWorkspaceRecords("todo", loadWorkspaceRecords("todo").filter((item) => item.id !== record.id));
    } catch {
      setFormError("Could not save this todo. Please try again.");
      return;
    }
    router.push("/todo");
  }

  const previewTodo: WorkspaceRecord = {
    id: "new-todo-preview",
    title: title.trim() || "New todo",
    status: existingTodo?.status ?? "Open",
    createdAt: new Date().toISOString(),
    ownerEmail: session.email,
    data: { title: title.trim(), priority, dueDate: dueAt === "pick-date" ? dueDate : dueAt === "none" ? "" : dateInputValue(dateForDayOffset(dueAt === "today" ? 0 : dueAt === "tomorrow" ? 1 : 7)), reminder: resolvedReminder(remindMe, reminderDateTime), remindMe, repeat, notes: sanitizeRichHtml(notes) },
  };

  return <WorkspacePageLayout
    className="project-detail-layout"
    icon={<CheckSquare2 size={18} />}
    title={todoId ? "Edit todo" : "Add new todo"}
    description={todoId ? "Update this personal reminder and its schedule." : "Add a personal reminder, choose when it should repeat, and include a note."}
    headerAction={<span className="inline-flex w-fit whitespace-nowrap rounded-md bg-blue-50 px-3 py-1.5 text-xs font-bold text-primary">{existingTodo?.status ?? "Open"}</span>}
    leftPanelClassName="min-h-[520px] lg:min-h-[720px]"
    rightPanelLabel="Todo preview"
    leftPanel={<form onSubmit={submit} className="space-y-5">
      <label className={labelClass}>Title <span className="text-rose-500">*</span><input required autoFocus maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} placeholder="What needs to get done?" /></label>

      <div><label className={labelClass}>Note</label><div className="mt-2"><RichContentEditor compact value={notes} onChange={setNotes} ariaLabel="Todo note" placeholder="Add a note…" /></div></div>

      <div ref={dropdownToolbarRef} className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
        <TodoDropdown label="Priority" value={priority} width="w-44" options={priorities.map((item) => ({ value: item, label: item, icon: priorityIcons[item], color: priorityColors[item] }))} onChange={(value) => setPriority(value as (typeof priorities)[number])} />
        <TodoDropdown label="Remind Me" value={remindMe} width="w-60" selectedLabel={remindMe === "pick-date-time" && reminderDateTime ? formatPickerValue(reminderDateTime, true) : undefined} options={[{ value: "none", label: "No reminder", icon: Clock3 }, { value: "later-today", label: "Later Today", icon: Clock3 }, { value: "tomorrow", label: "Tomorrow", icon: CalendarDays }, { value: "next-week", label: "Next Week", icon: CalendarDays }, { value: "pick-date-time", label: "Pick a date & time", icon: AlarmClock }]} onChange={(value) => { setRemindMe(value); if (["later-today", "tomorrow", "next-week"].includes(value)) { setReminderDateTime(localDateTimeValue(relativeReminderDate(value))); setActiveDatePicker(null); } else if (value === "pick-date-time") { if (!reminderDateTime) setReminderDateTime(`${dateInputValue(new Date())}T09:00`); setActiveDatePicker("reminder"); } else setActiveDatePicker(null); }} />
        <TodoDropdown label="Due at" value={dueAt} width="w-60" selectedLabel={dueAt === "pick-date" && dueDate ? formatPickerValue(dueDate) : undefined} options={[{ value: "none", label: "No due date", icon: CalendarDays }, { value: "today", label: "Today", icon: CalendarDays }, { value: "tomorrow", label: "Tomorrow", icon: CalendarDays }, { value: "next-week", label: "Next week", icon: CalendarDays }, { value: "pick-date", label: "Pick a Date", icon: CalendarDays }]} onChange={(value) => { setDueAt(value); if (["today", "tomorrow", "next-week"].includes(value)) { setDueDate(dateInputValue(dateForDayOffset(value === "today" ? 0 : value === "tomorrow" ? 1 : 7))); setActiveDatePicker(null); } else if (value === "pick-date") setActiveDatePicker("due"); else setActiveDatePicker(null); }} />
        <TodoDropdown label="Repeat" value={repeat} width="w-48" disabled={isDatabaseTodo} options={[{ value: "none", label: "Does not repeat", icon: Repeat2 }, { value: "daily", label: "Daily", icon: Repeat2 }, { value: "weekly", label: "Weekly", icon: Repeat2 }, { value: "monthly", label: "Monthly", icon: Repeat2 }, { value: "yearly", label: "Yearly", icon: Repeat2 }]} onChange={(value) => setRepeat(value)} />
        {formError && <p role="alert" className="w-full text-xs text-rose-700">{formError}</p>}
        <div className="ml-auto flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">{todoId && <button type="button" disabled={!existingTodo || removing} onClick={() => setConfirmRemove(true)} className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"><Trash2 size={14} />{removing ? "Removing…" : "Remove todo"}</button>}<Link href="/todo" className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</Link><button disabled={!sessionReady || !editLoaded || removing} type="submit" className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"><Plus size={14} />{todoId ? "Save changes" : "Add todo"}</button></div>
      </div>
      {activeDatePicker && <section aria-label={activeDatePicker === "due" ? "Choose due date" : "Choose reminder date and time"} className="mt-3 max-w-sm rounded-md border border-slate-200 bg-slate-50 p-3">
        <div className="mb-2 flex items-center justify-between"><p className="text-xs font-semibold text-slate-700">{activeDatePicker === "due" ? "Choose due date" : "Choose reminder date & time"}</p><button type="button" onClick={() => setActiveDatePicker(null)} className="text-xs font-medium text-slate-500 hover:text-slate-800">Close</button></div>
        {activeDatePicker === "due" ? <CalendarDatePicker value={dueDate} onChange={setDueDate} min={dateInputValue(new Date())} placeholder="Choose date" ariaLabel="Due date" openOnMount popoverPlacement="top" className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-primary" /> : <>
          <CalendarDatePicker value={reminderDateTime.slice(0, 10)} onChange={(date) => setReminderDateTime(`${date}T${reminderDateTime.slice(11, 16) || "09:00"}`)} min={dateInputValue(new Date())} placeholder="Choose date" ariaLabel="Reminder date" openOnMount popoverPlacement="top" className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-primary" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="block text-[10px] font-semibold text-slate-500">Hour<select aria-label="Reminder hour" required value={reminderDateTime.slice(11, 13)} onChange={(event) => setReminderDateTime(`${reminderDateTime.slice(0, 10)}T${event.target.value}:${reminderDateTime.slice(14, 16) || "00"}`)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-primary">{Array.from({ length: 24 }, (_, hour) => <option key={hour} value={String(hour).padStart(2, "0")}>{String(hour).padStart(2, "0")}</option>)}</select></label>
            <label className="block text-[10px] font-semibold text-slate-500">Minute<select aria-label="Reminder minute" required value={reminderDateTime.slice(14, 16)} onChange={(event) => setReminderDateTime(`${reminderDateTime.slice(0, 10)}T${reminderDateTime.slice(11, 13)}:${event.target.value}`)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-primary">{Array.from({ length: 60 }, (_, minute) => <option key={minute} value={String(minute).padStart(2, "0")}>{String(minute).padStart(2, "0")}</option>)}</select></label>
          </div>
        </>}
      </section>}
      <ConfirmDialog open={confirmRemove} title="Remove this todo?" description={<>“{existingTodo?.title}” will be permanently removed. This cannot be undone.</>} confirmLabel="Remove todo" busy={removing} onCancel={() => setConfirmRemove(false)} onConfirm={() => void removeTodo()} />
    </form>}
    rightPanel={<TodoDirectoryPreview todo={previewTodo} />}
  />;
}
