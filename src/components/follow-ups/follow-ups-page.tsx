"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Clock3, Mail, MessageCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import { loadFollowUpRecords, type FollowUpPreviewRecord } from "@/features/follow-ups/follow-up-preview-store";

export function FollowUpsPage({ personal }: { personal: boolean }) {
  const [records, setRecords] = useState<FollowUpPreviewRecord[]>([]);
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  useEffect(() => {
    setSession(getPreviewSession());
    setRecords(loadFollowUpRecords());
  }, []);
  const visibleRecords = useMemo(() => {
    const scoped = personal ? records.filter((record) => record.assignedToEmail.toLowerCase() === session.email) : records;
    return scoped.filter((record) => record.status === "Scheduled").sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [personal, records, session.email]);
  const title = personal ? "My Follow-ups" : "Follow-ups";
  const description = personal ? "See the upcoming reminders assigned to you and the contact method selected for each one." : "Review upcoming follow-ups scheduled across the team. This workspace is available to staff roles.";
  const emailCount = visibleRecords.filter((record) => record.channel !== "whatsapp").length;
  const whatsappCount = visibleRecords.length - emailCount;
  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout icon={<Clock3 size={18}/>} title={title} description={description} rightPanelBreakpoint="xl" rightPanelLabel="Follow-up overview"
      leftPanel={<div className="min-h-[520px]"><div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="text-sm font-bold text-slate-900">Upcoming</h3><p className="mt-1 text-xs text-slate-500">{visibleRecords.length} scheduled {visibleRecords.length === 1 ? "follow-up" : "follow-ups"}</p></div><div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500"><span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-2"><Mail size={13}/>Email</span><span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-2"><MessageCircle size={13}/>WhatsApp</span></div></div>
        {visibleRecords.length ? <div className="divide-y divide-slate-100">{visibleRecords.map((record) => <article key={record.id} className="grid gap-3 py-4 sm:grid-cols-[150px_minmax(0,1fr)_150px] sm:items-center"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Follow-up date</p><p className="mt-1 text-sm font-semibold text-slate-900">{new Date(`${record.dueDate}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p></div><div className="min-w-0"><h4 className="truncate text-sm font-bold text-slate-900">{record.contactName}</h4><p className="mt-1 truncate text-xs text-slate-500">{record.relatedTitle} · {record.title}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">{record.contactEmail && <span>{record.contactEmail}</span>}{record.contactPhone && <span>{record.contactPhone}</span>}{!personal && record.assignedToName && <span>Owner: {record.assignedToName}</span>}</div></div><span className={`inline-flex w-fit items-center gap-1.5 rounded-md px-2.5 py-2 text-[11px] font-semibold ${record.channel === "whatsapp" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"}`}>{record.channel === "whatsapp" ? <MessageCircle size={13}/> : <Mail size={13}/>} {record.channel === "whatsapp" ? "WhatsApp" : "Email"}</span></article>)}</div> : <EmptyState icon={Clock3} title="No follow-ups scheduled" description={personal ? "Follow-ups assigned to you will appear here with their due date, related opportunity, and notification method." : "Upcoming reminders across the team will appear here with their owner, due date, related opportunity, and notification method."} action={personal ? <Link href="/profile" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-primary">Review my contact preferences<ArrowRight size={14}/></Link> : undefined}/>}
      </div>}
      rightPanel={<div className="space-y-5"><div className="border-b border-slate-100 pb-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Schedule overview</p><h3 className="mt-1 font-heading text-base font-bold text-slate-900">Upcoming reminders</h3></div><div className="grid grid-cols-2 gap-3"><div className="rounded-md bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scheduled</p><p className="mt-1 text-xl font-bold text-slate-900">{visibleRecords.length}</p></div><div className="rounded-md bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email</p><p className="mt-1 text-xl font-bold text-slate-900">{emailCount}</p></div><div className="col-span-2 rounded-md bg-emerald-50/70 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">WhatsApp</p><p className="mt-1 text-xl font-bold text-emerald-800">{whatsappCount}</p></div></div><div className="border-t border-slate-100 pt-4"><p className="flex items-center gap-2 text-xs font-semibold text-slate-700"><CalendarDays size={14} className="text-primary"/>Reminders are ordered by their due date.</p><p className="mt-2 text-xs leading-5 text-slate-500">Totals reflect the scheduled reminders currently visible in this list.</p></div></div>}
    />
    <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Follow-up records are saved in this browser preview. Email and WhatsApp reminders are not sent until those services are connected.</p>
  </div>;
}
