"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3,
  Inbox, Mail, MessageCircle, Search, Send, Users,
} from "lucide-react";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import { loadFollowUpRecords, type FollowUpPreviewRecord } from "@/features/follow-ups/follow-up-preview-store";

type AppPage = "calendar" | "chat" | "email" | "follow-ups" | "my-follow-ups";

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function PageHeading({ eyebrow, title, description, icon: Icon }: { eyebrow: string; title: string; description: string; icon: typeof CalendarDays }) {
  return <section className="rounded-md border border-border bg-white p-4 shadow-sm sm:p-5"><div className="flex items-center gap-3.5 sm:gap-4"><span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary sm:size-11"><Icon size={20}/></span><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">{eyebrow}</p><div className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4"><h2 className="shrink-0 font-heading text-2xl font-extrabold tracking-tight text-slate-950">{title}</h2><p className="max-w-3xl text-xs leading-5 text-slate-500 sm:text-sm">{description}</p></div></div></div></section>;
}

function EmptyState({ icon: Icon, title, description, action }: { icon: typeof Inbox; title: string; description: string; action?: ReactNode }) {
  return <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center"><span className="flex size-12 items-center justify-center rounded-md bg-slate-50 text-slate-400"><Icon size={21}/></span><h3 className="mt-4 text-sm font-bold text-slate-900">{title}</h3><p className="mt-2 max-w-md text-xs leading-5 text-slate-500">{description}</p>{action}</div>;
}

function CalendarPage() {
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

  return <div className="space-y-6"><PageHeading eyebrow="Workspace app" title="Calendar" description="Keep project milestones, meetings, and upcoming follow-ups in one shared view." icon={CalendarDays}/>
    <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="rounded-md border border-border bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Month view</p><h3 className="mt-1 font-heading text-xl font-bold text-slate-900">{monthNames[month.getMonth()]} {month.getFullYear()}</h3></div><div className="flex items-center gap-2"><button type="button" onClick={() => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(now.getDate()); }} className="h-9 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">Today</button><button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)} className="flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"><ChevronLeft size={16}/></button><button type="button" aria-label="Next month" onClick={() => moveMonth(1)} className="flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"><ChevronRight size={16}/></button></div></div>
        <div className="mt-6 grid grid-cols-7 border-l border-t border-slate-100">{weekdays.map((day) => <div key={day} className="border-b border-r border-slate-100 bg-slate-50 px-1 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:py-3">{day}</div>)}{cells.map((day, index) => <button key={`${day ?? "blank"}-${index}`} type="button" disabled={!day} onClick={() => day && setSelectedDate(day)} className={`min-h-14 border-b border-r border-slate-100 p-1.5 text-left text-xs transition sm:min-h-20 sm:p-2 ${!day ? "cursor-default bg-slate-50/50" : selectedDate === day ? "bg-blue-50/70" : "bg-white hover:bg-slate-50"}`}><span className={`inline-flex size-7 items-center justify-center rounded-full ${day === selectedDate ? "bg-primary font-bold text-white" : day && isCurrentMonth && day === today.getDate() ? "border border-blue-200 font-bold text-primary" : "text-slate-600"}`}>{day ?? ""}</span></button>)}</div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-400"><span className="size-2 rounded-full bg-primary"/>Selected date: {monthNames[month.getMonth()]} {selectedDate}, {month.getFullYear()}</div>
      </div>
      <aside className="rounded-md border border-border bg-white shadow-sm"><div className="border-b border-slate-100 p-5"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Schedule</p><h3 className="mt-1 font-heading text-base font-bold text-slate-900">{monthNames[month.getMonth()]} {selectedDate}</h3></div><EmptyState icon={CalendarDays} title="Nothing scheduled" description="Meetings, milestones, and follow-ups for this date will appear here when scheduling is connected."/></aside>
    </section>
    <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Calendar navigation is ready. Events and reminders will appear after calendar data is connected.</p>
  </div>;
}

function ChatPage() {
  const [search, setSearch] = useState("");
  return <div className="space-y-6"><PageHeading eyebrow="Workspace app" title="Chat" description="Keep project conversations and team messages together with the work they belong to." icon={MessageCircle}/>
    <section className="grid min-h-[520px] overflow-hidden rounded-md border border-border bg-white shadow-sm md:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="border-b border-slate-100 md:border-b-0 md:border-r"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-4"><h3 className="text-sm font-bold text-slate-900">Conversations</h3><span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">0</span></div><div className="relative p-3"><Search size={14} className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-primary" placeholder="Search conversations"/></div><div className="px-3 pb-4"><p className="rounded-md bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">All messages</p><p className="px-3 py-5 text-center text-xs text-slate-400">No conversations yet.</p></div></aside>
      <div className="flex min-h-80 flex-col items-center justify-center px-6 py-12 text-center"><span className="flex size-14 items-center justify-center rounded-md bg-blue-50 text-primary"><MessageCircle size={23}/></span><h3 className="mt-5 font-heading text-lg font-bold text-slate-900">Your conversations will appear here</h3><p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">Project and team messages will be grouped by conversation when chat is connected.</p><div className="mt-5 flex items-center gap-2 text-[11px] text-slate-400"><Users size={14}/>Private, role-aware conversations</div></div>
    </section><p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Messaging is a preview workspace. Live messages, attachments, and notifications are not connected yet.</p>
  </div>;
}

function EmailPage() {
  const [folder, setFolder] = useState("Inbox");
  const folders = ["Inbox", "Starred", "Sent", "Drafts"];
  return <div className="space-y-6"><PageHeading eyebrow="Workspace app" title="Email" description="Keep client and project email organized alongside your workspace." icon={Mail}/>
    <section className="overflow-hidden rounded-md border border-border bg-white shadow-sm"><div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap gap-1">{folders.map((item) => <button type="button" key={item} onClick={() => setFolder(item)} className={`rounded-md px-3 py-2 text-xs font-semibold ${folder === item ? "bg-blue-50 text-primary" : "text-slate-500 hover:bg-slate-50"}`}>{item}</button>)}</div><button type="button" disabled className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3.5 text-xs font-bold text-white opacity-50"><Send size={14}/>Compose</button></div><EmptyState icon={Inbox} title={`${folder} is empty`} description="Your workspace email will appear here after an email account is connected." action={<span className="mt-4 inline-flex items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-500"><Mail size={13}/>No mailbox connected</span>}/></section>
    <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Email is not connected to a mailbox yet. No messages are being sent or received from this preview.</p>
  </div>;
}

function FollowUpsPage({ personal }: { personal: boolean }) {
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
  return <div className="space-y-6"><PageHeading eyebrow={personal ? "Personal workspace" : "Team workspace"} title={title} description={description} icon={Clock3}/>
    <section className="overflow-hidden rounded-md border border-border bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h3 className="text-sm font-bold text-slate-900">Upcoming</h3><p className="mt-1 text-xs text-slate-500">{visibleRecords.length} scheduled {visibleRecords.length === 1 ? "follow-up" : "follow-ups"}</p></div><div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500"><span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-2"><Mail size={13}/>Email</span><span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-2"><MessageCircle size={13}/>WhatsApp</span></div></div>
      {visibleRecords.length ? <div className="divide-y divide-slate-100">{visibleRecords.map((record) => <article key={record.id} className="grid gap-3 p-4 sm:grid-cols-[150px_minmax(0,1fr)_150px] sm:items-center sm:px-5"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Follow-up date</p><p className="mt-1 text-sm font-semibold text-slate-900">{new Date(`${record.dueDate}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p></div><div className="min-w-0"><h4 className="truncate text-sm font-bold text-slate-900">{record.contactName}</h4><p className="mt-1 truncate text-xs text-slate-500">{record.relatedTitle} · {record.title}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">{record.contactEmail && <span>{record.contactEmail}</span>}{record.contactPhone && <span>{record.contactPhone}</span>}{!personal && record.assignedToName && <span>Owner: {record.assignedToName}</span>}</div></div><span className={`inline-flex w-fit items-center gap-1.5 rounded-md px-2.5 py-2 text-[11px] font-semibold ${record.channel === "whatsapp" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"}`}>{record.channel === "whatsapp" ? <MessageCircle size={13}/> : <Mail size={13}/>} {record.channel === "whatsapp" ? "WhatsApp" : "Email"}</span></article>)}</div> : <EmptyState icon={Clock3} title="No follow-ups scheduled" description={personal ? "Follow-ups assigned to you will appear here with their due date, related opportunity, and notification method." : "Upcoming reminders across the team will appear here with their owner, due date, related opportunity, and notification method."} action={personal ? <Link href="/profile" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-primary">Review my contact preferences<ArrowRight size={14}/></Link> : undefined}/>}
    </section>
    <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Follow-up records are saved in this browser preview. Email and WhatsApp reminders are not sent until those services are connected.</p>
  </div>;
}

export function DashboardAppPage({ page }: { page: AppPage }) {
  if (page === "calendar") return <CalendarPage/>;
  if (page === "chat") return <ChatPage/>;
  if (page === "email") return <EmailPage/>;
  return <FollowUpsPage personal={page === "my-follow-ups"}/>;
}
