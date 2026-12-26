import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BriefcaseBusiness, CheckSquare2, Clock3, Sparkles,
  FolderKanban, LayoutGrid,
} from "lucide-react";
import type { AuthUser } from "@/features/authentication/server-session";
import { getDashboardData, type DashboardItem } from "@/features/dashboard/role-dashboard-data";

const metricIcons = [LayoutGrid, FolderKanban, CheckSquare2, Clock3];
const tones = ["bg-blue-50 text-blue-600", "bg-emerald-50 text-emerald-700", "bg-violet-50 text-violet-700", "bg-amber-50 text-amber-700"];

function ItemList({ items, empty }: { items: DashboardItem[]; empty: string }) {
  if (!items.length) return <div className="flex min-h-40 items-center justify-center px-5 text-center text-sm text-slate-500">{empty}</div>;
  return <div className="divide-y divide-slate-100">
    {items.map(item => <Link key={item.id} href={item.href} className="group flex items-center gap-3 px-5 py-4 transition hover:bg-slate-50 sm:px-6">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500"><BriefcaseBusiness size={16}/></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-900 group-hover:text-primary">{item.title}</span>
        <span className="mt-1 block truncate text-xs text-slate-500">{item.detail}</span></span>
      <span className="shrink-0 rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">{item.status}</span>
    </Link>)}
  </div>;
}

export async function RoleDashboardHome({ user }: { user: AuthUser }) {
  let data;
  try { data = await getDashboardData(user); }
  catch {
    return <section className="rounded-md border border-border bg-white p-6">
      <h1 className="font-heading text-xl font-bold">Dashboard</h1>
      <p role="alert" className="mt-3 text-sm text-slate-600">Dashboard data could not be loaded.</p>
      <Link href="/dashboard" prefetch={false} className="mt-4 inline-flex text-sm font-semibold text-primary">Try again <ArrowRight size={16}/></Link>
    </section>;
  }
  const hero = {
    ADMIN: { eyebrow: "Agency overview", title: "A clear view of the whole operation.", description: "Review incoming requests, monitor delivery, and keep your team aligned from one workspace.", href: "/inquiries", action: "Review inquiries" },
    EMPLOYEE: { eyebrow: "My delivery workspace", title: "Focus on the next useful step.", description: "See assigned work, keep project tasks moving, and review your daily time summary.", href: "/tasks", action: "Open my tasks" },
    SALESPERSON: { eyebrow: "Sales workspace", title: "Keep every opportunity moving.", description: "Organize your lead pipeline, follow-ups, and client conversations in one place.", href: "/inquiries", action: "Review inquiries" },
    CLIENT: { eyebrow: "Client workspace", title: "Your project, clearly in view.", description: "Follow project progress and reach your team whenever you need support.", href: "/projects", action: "View my projects" },
  }[user.role];
  return <div className="workspace-directory-layout space-y-6">
    <section className="relative isolate overflow-hidden rounded-md bg-gradient-to-br from-slate-950 via-[#123B78] to-blue-700 p-6 text-white shadow-xl shadow-blue-950/10 sm:p-8 lg:p-10">
      <div className="pointer-events-none absolute -right-16 -top-32 -z-10 size-[27rem] rounded-full bg-sky-400/20 blur-3xl"/>
      <div className="pointer-events-none absolute -bottom-36 right-1/3 -z-10 size-[22rem] rounded-full bg-emerald-400/10 blur-3xl"/>
      <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.17em] text-blue-100"><Sparkles size={13} className="text-emerald-300"/>{hero.eyebrow}</p>
      <div className="mt-6 flex flex-col justify-between gap-7 md:flex-row md:items-end">
        <div className="max-w-2xl"><p className="text-sm font-medium text-blue-100/80">Welcome back, {user.name}</p>
          <h1 className="mt-2 font-heading text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{hero.title}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80">{hero.description}</p>
        </div>
        <Link href={hero.href} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-white px-5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-blue-50">{hero.action}<ArrowUpRight size={16}/></Link>
      </div>
    </section>
    <section aria-label="Workspace summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {data.metrics.map((metric, i) => { const Icon = metricIcons[i % metricIcons.length]; return <Link key={metric.label} href={metric.href} className="group rounded-lg border border-border bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md">
        <div className="flex items-start justify-between"><span className={`flex size-10 items-center justify-center rounded-md ${tones[i % tones.length]}`}><Icon size={19}/></span><ArrowUpRight size={16} className="text-slate-300 group-hover:text-primary"/></div>
        <p className="mt-4 text-sm font-semibold text-slate-600">{metric.label}</p>
        <p className="mt-1 font-heading text-3xl font-extrabold tracking-tight text-slate-950">{metric.value}</p>
        <p className="mt-1 text-xs text-slate-500">{metric.detail}</p>
      </Link>; })}
    </section>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
      <section className="overflow-hidden rounded-lg border border-border bg-white shadow-sm">
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-5 sm:px-6">
          <div><h2 className="font-heading text-lg font-bold text-slate-950">{data.queueTitle}</h2><p className="mt-1 text-sm text-slate-500">{data.queueDescription}</p></div>
          <Link href={data.queueHref} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">View all <ArrowRight size={14}/></Link>
        </header>
        <ItemList items={data.queue} empty="Nothing to show here yet."/>
      </section>
      <div className="space-y-5">
        <section className="overflow-hidden rounded-lg border border-border bg-white shadow-sm">
          <header className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-5">
            <h2 className="font-heading text-base font-bold text-slate-950">{data.sideTitle}</h2>
            <Link href={data.sideHref} className="text-xs font-semibold text-primary">View all</Link>
          </header>
          <ItemList items={data.side} empty="No items scheduled."/>
        </section>
      </div>
    </div>
  </div>;
}
