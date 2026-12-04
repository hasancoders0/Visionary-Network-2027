"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CheckSquare2, Plus } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import { loadWorkspaceRecords, saveWorkspaceRecords, type WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "block text-xs font-semibold text-slate-700";
const priorities = ["Low", "Normal", "High"] as const;

function FormSectionTitle() {
  return <div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-blue-50 text-primary"><CheckSquare2 size={16}/></span><h3 className="font-heading text-base font-bold text-slate-900">Todo details</h3></div>;
}

export function TodoForm() {
  const router = useRouter();
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  const [sessionReady, setSessionReady] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<(typeof priorities)[number]>("Normal");
  const [dueDate, setDueDate] = useState("");
  const [reminder, setReminder] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    setSession(getPreviewSession());
    setSessionReady(true);
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data: Record<string, string> = {
      title: title.trim(),
      priority,
      dueDate,
      reminder,
      notes: sanitizeRichHtml(notes),
    };
    const record: WorkspaceRecord = {
      id: `todo-${crypto.randomUUID()}`,
      title: title.trim(),
      status: "Open",
      data,
      createdAt: new Date().toISOString(),
      ownerEmail: session.email,
      createdByEmail: session.email,
    };
    saveWorkspaceRecords("todo", [...loadWorkspaceRecords("todo"), record]);
    router.push("/todo");
  }

  return <div className="mx-auto max-w-4xl space-y-5">
    <div>
      <Link href="/todo" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14}/>Back to personal todo</Link>
      <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Personal workspace</p>
      <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Add todo</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">Keep private reminders and daily actions in a lightweight personal list.</p>
    </div>

    <form onSubmit={submit} className="space-y-5">
      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7">
        <FormSectionTitle/>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Todo <span className="text-rose-500">*</span><input required autoFocus value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} placeholder="What needs to get done?"/></label>
          <label className={labelClass}>Priority<select value={priority} onChange={(event) => setPriority(event.target.value as (typeof priorities)[number])} className={inputClass}>{priorities.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className={labelClass}>Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className={inputClass}/></label>
          <label className={labelClass}>Reminder date<input type="date" value={reminder} onChange={(event) => setReminder(event.target.value)} className={inputClass}/></label>
          <div className="sm:col-span-2"><label className={labelClass}>Notes</label><div className="mt-2"><RichContentEditor value={notes} onChange={setNotes} ariaLabel="Todo notes" placeholder="Add notes, useful links, or details for this reminder."/></div></div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Link href="/todo" className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link><button disabled={!sessionReady} type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"><Plus size={14}/>Add todo</button></div>
      <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Personal todo items are saved in this browser preview only. They remain separate from shared project tasks.</p>
    </form>
  </div>;
}
