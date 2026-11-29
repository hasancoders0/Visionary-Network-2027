"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarClock, CheckCircle2, ClipboardList, FileText, Sparkles, TrendingUp, Users, WalletCards } from "lucide-react";
import { DEMO_SESSION_KEY, type DemoRole } from "@/features/authentication/demo-accounts";
import { StatCard } from "@/components/ui/stat-card";

type Metric = { label: string; hint: string; icon: typeof BriefcaseBusiness; tone: "blue" | "green" | "amber" | "rose" };
type RoleContent = { eyebrow: string; title: string; description: string; metrics: Metric[]; actions: { href: string; label: string; description: string; icon: typeof BriefcaseBusiness }[]; feedTitle: string; feedDescription: string };

const roleContent: Record<DemoRole, RoleContent> = {
  admin: {
    eyebrow: "Agency overview",
    title: "A clear view of the whole operation.",
    description: "Review incoming requests, monitor delivery, and keep your team aligned from one workspace.",
    metrics: [
      { label: "Project requests", hint: "Awaiting your review", icon: FileText, tone: "blue" },
      { label: "Active projects", hint: "Across the agency", icon: BriefcaseBusiness, tone: "green" },
      { label: "Open opportunities", hint: "In the sales pipeline", icon: TrendingUp, tone: "amber" },
      { label: "Team hours", hint: "Tracked this month", icon: CalendarClock, tone: "rose" },
    ],
    actions: [
      { href: "/project-requests", label: "Review project requests", description: "Qualify new briefs and move work forward", icon: FileText },
      { href: "/projects", label: "Manage projects", description: "Check milestones, owners, and delivery", icon: BriefcaseBusiness },
      { href: "/team-management", label: "Team and attendance", description: "Review team activity and working hours", icon: Users },
    ],
    feedTitle: "Agency activity",
    feedDescription: "Project updates, request reviews, and team activity will appear here as records are connected.",
  },
  employee: {
    eyebrow: "My delivery workspace",
    title: "Focus on the next useful step.",
    description: "See assigned work, keep project tasks moving, and review your daily time summary.",
    metrics: [
      { label: "Assigned projects", hint: "Projects you are working on", icon: BriefcaseBusiness, tone: "blue" },
      { label: "Open tasks", hint: "Tasks assigned to you", icon: ClipboardList, tone: "amber" },
      { label: "Hours today", hint: "From your work timer", icon: CalendarClock, tone: "green" },
      { label: "Hours this month", hint: "Your recorded delivery time", icon: CalendarClock, tone: "rose" },
    ],
    actions: [
      { href: "/tasks", label: "Review my tasks", description: "Check priorities and update progress", icon: ClipboardList },
      { href: "/projects", label: "Open my projects", description: "See milestones and project notes", icon: BriefcaseBusiness },
      { href: "/time-tracker", label: "Review work hours", description: "Check daily and monthly time logs", icon: CalendarClock },
    ],
    feedTitle: "My recent work",
    feedDescription: "Assigned tasks, project notes, and work log updates will appear here.",
  },
  salesperson: {
    eyebrow: "Sales workspace",
    title: "Keep every opportunity moving.",
    description: "Organize your lead pipeline, follow-ups, and client conversations in one place.",
    metrics: [
      { label: "My leads", hint: "Leads assigned to you", icon: Users, tone: "blue" },
      { label: "Open opportunities", hint: "Deals in your pipeline", icon: TrendingUp, tone: "amber" },
      { label: "Follow-ups due", hint: "Your next client actions", icon: ClipboardList, tone: "rose" },
      { label: "Hours today", hint: "From your work timer", icon: CalendarClock, tone: "green" },
    ],
    actions: [
      { href: "/leads", label: "Work my leads", description: "Review prospects and qualification notes", icon: Users },
      { href: "/opportunities", label: "Update opportunities", description: "Move deals through the sales pipeline", icon: TrendingUp },
      { href: "/todo", label: "Plan follow-ups", description: "Keep calls, emails, and next steps on track", icon: ClipboardList },
    ],
    feedTitle: "Sales activity",
    feedDescription: "Lead updates, upcoming follow-ups, and recent client conversations will appear here.",
  },
  client: {
    eyebrow: "Client workspace",
    title: "Your project, clearly in view.",
    description: "Follow project progress, review billing, and reach your team whenever you need support.",
    metrics: [
      { label: "My projects", hint: "Your active work", icon: BriefcaseBusiness, tone: "blue" },
      { label: "Next milestone", hint: "Upcoming project checkpoint", icon: CheckCircle2, tone: "green" },
      { label: "Invoices", hint: "Items needing your attention", icon: WalletCards, tone: "amber" },
      { label: "Work diary", hint: "Recent project activity", icon: CalendarClock, tone: "rose" },
    ],
    actions: [
      { href: "/projects", label: "View project progress", description: "Review milestones and recent updates", icon: BriefcaseBusiness },
      { href: "/invoices", label: "Open invoices", description: "Review payment status and billing", icon: WalletCards },
      { href: "/apps/chat", label: "Message your team", description: "Ask a question or share a project update", icon: Users },
    ],
    feedTitle: "Project updates",
    feedDescription: "Milestone updates, shared files, and your project team's notes will appear here.",
  },
};

export function RoleDashboardHome() {
  const [user, setUser] = useState<{ name: string; role: DemoRole } | null>(null);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored) as { name?: string; role?: DemoRole };
      if (parsed.name && parsed.role && parsed.role in roleContent) setUser({ name: parsed.name, role: parsed.role });
    } catch {
      setUser(null);
    }
  }, []);

  if (!user) return <div className="space-y-6" aria-busy="true"><div className="h-56 animate-pulse rounded-md bg-slate-200" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((item) => <div key={item} className="h-36 animate-pulse rounded-md bg-white" />)}</div></div>;

  const content = roleContent[user.role];
  return <div className="space-y-8">
    <section className="relative isolate overflow-hidden rounded-md bg-gradient-to-br from-slate-950 via-[#123B78] to-blue-700 p-6 text-white shadow-xl shadow-blue-950/10 sm:p-8 lg:p-10">
      <div className="pointer-events-none absolute -right-16 -top-32 -z-10 size-[27rem] rounded-full bg-sky-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 right-1/3 -z-10 size-[22rem] rounded-full bg-emerald-400/10 blur-3xl" />
      <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.17em] text-blue-100"><Sparkles size={13} className="text-emerald-300" />{content.eyebrow}</p>
      <div className="mt-6 flex flex-col justify-between gap-7 md:flex-row md:items-end">
        <div className="max-w-2xl"><p className="text-sm font-medium text-blue-100/80">Welcome back, {user.name}</p><h2 className="mt-2 font-heading text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{content.title}</h2><p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80">{content.description}</p></div>
        <Link href={user.role === "admin" ? "/project-requests" : user.role === "employee" ? "/tasks" : user.role === "salesperson" ? "/leads" : "/projects"} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-white px-5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-blue-50">{user.role === "admin" ? "Review requests" : user.role === "employee" ? "Open my tasks" : user.role === "salesperson" ? "Open my leads" : "View my projects"}<ArrowUpRight size={16} /></Link>
      </div>
    </section>

    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">At a glance</p><h3 className="mt-1 font-heading text-xl font-bold text-slate-900">{content.eyebrow}</h3></div><span className="text-xs text-slate-500">Live figures will appear when workspace data is connected</span></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{content.metrics.map((metric) => <StatCard key={metric.label} label={metric.label} value="—" hint={metric.hint} icon={metric.icon} tone={metric.tone} />)}</div>
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
      <div className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-start justify-between gap-4"><div><h3 className="font-heading text-lg font-bold text-slate-900">{content.feedTitle}</h3><p className="mt-1 text-sm text-slate-500">{content.feedDescription}</p></div><span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><BriefcaseBusiness size={18} /></span></div><div className="mt-6 flex min-h-36 flex-col items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50/70 px-5 text-center"><span className="flex size-10 items-center justify-center rounded-md bg-white text-primary shadow-sm"><CheckCircle2 size={18} /></span><p className="mt-3 text-sm font-semibold text-slate-800">Your workspace is ready</p><p className="mt-1 max-w-md text-xs leading-5 text-slate-500">Connected records will show here as this workflow is implemented.</p></div></div>
      <div className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><h3 className="font-heading text-lg font-bold text-slate-900">Quick access</h3><p className="mt-1 text-sm text-slate-500">Go straight to your most-used workspace areas.</p><div className="mt-4 space-y-2">{content.actions.map((action) => { const Icon = action.icon; return <Link key={action.href} href={action.href} className="group flex items-center gap-3 rounded-md border border-slate-100 px-3 py-3 transition hover:border-blue-100 hover:bg-blue-50/50"><span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-slate-50 text-slate-500 group-hover:bg-white group-hover:text-primary"><Icon size={17} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">{action.label}</span><span className="mt-0.5 block truncate text-[11px] text-slate-500">{action.description}</span></span><ArrowRight size={15} className="shrink-0 text-slate-400 group-hover:text-primary" /></Link>; })}</div></div>
    </section>
  </div>;
}
