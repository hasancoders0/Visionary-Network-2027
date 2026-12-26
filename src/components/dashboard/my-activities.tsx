"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useMemo, useState } from "react";
import { Clock3, Search, Users } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { WorkDiary } from "@/components/work-diary/work-diary";
import type { WorkDiaryEntry, WorkDiaryMemberSummary } from "@/components/work-diary/types";

type Staff = { id: string; name: string; role: string; status: string };
type StaffHours = Staff & { mtd: number; today: number };
type Metrics = { monthToDate: number; lastMonth: number; thisWeek: number; today: number };
type Attendance = { user: Staff; entries: WorkDiaryEntry[]; manualMinutes: Record<string, number>; metrics: Metrics; excludedSessions?: number };
const labels: [keyof Metrics, string][] = [["monthToDate", "Month to date"], ["lastMonth", "Last month"], ["thisWeek", "This week"], ["today", "Today"]];
const roleLabel = (role: string) => ({ ADMIN: "Admin", EMPLOYEE: "Employee", SALESPERSON: "Salesperson" }[role] ?? role);
const hours = (seconds: number) => {
  const minutes = Math.floor(Math.max(0, Number.isFinite(seconds) ? seconds : 0) / 60);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
};

function DiarySkeleton() {
  return <div role="status" aria-label="Loading work diary" className="animate-pulse space-y-4 motion-reduce:animate-none">
    <div className="h-5 w-28 rounded bg-slate-200"/>
    <div className="grid gap-4 rounded-lg border border-slate-200 p-4 md:grid-cols-[minmax(180px,0.8fr)_minmax(0,1.5fr)]">
      <div className="space-y-3 rounded-lg bg-slate-50 p-3">
        <div className="mx-auto h-4 w-28 rounded bg-slate-200"/>
        <div className="grid grid-cols-7 gap-2">{Array.from({ length: 35 }, (_, i) => <span key={i} className="aspect-square rounded-full bg-slate-200"/>)}</div>
      </div>
      <div className="space-y-4">{Array.from({ length: 7 }, (_, i) => <div key={i} className="flex items-center gap-3 py-2">
        <span className="h-3 w-20 rounded bg-slate-200"/><span className="h-2 flex-1 rounded-full bg-slate-100"/><span className="h-3 w-12 rounded bg-slate-200"/>
      </div>)}</div>
    </div>
    <div className="h-20 rounded-lg bg-slate-100"/>
  </div>;
}

function StaffSkeleton() {
  return <div role="status" aria-label="Loading staff" className="animate-pulse space-y-3 motion-reduce:animate-none">
    {Array.from({ length: 5 }, (_, i) => <div key={i} className="space-y-2 px-3 py-2">
      <div className="h-3 w-28 rounded bg-slate-200"/><div className="h-2.5 w-16 rounded bg-slate-100"/>
    </div>)}
  </div>;
}

function AttendanceView({ userId, admin = false, attendancePage = false, directory }: { userId?: string; admin?: boolean; attendancePage?: boolean; directory?: React.ReactNode }) {
  const [date, setDate] = useState("");
  const [data, setData] = useState<Attendance | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (userId) params.set("userId", userId);
    if (date) params.set("date", date);
    void dashboardFetch("/api/attendance?" + params, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const result = await response.json() as Attendance & { error?: string };
        if (!response.ok) throw new Error(result.error || "Could not load attendance.");
        if (!controller.signal.aborted) { setData(result); setError(""); }
      }).catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load attendance.");
      });
    return () => controller.abort();
  }, [userId, date]);
  const members = useMemo<WorkDiaryMemberSummary[]>(() => data ? [{
    userId: data.user.id, name: data.user.name, todaySeconds: data.metrics.today,
    thisWeekSeconds: data.metrics.thisWeek, lastWeekSeconds: 0, totalWorkSeconds: 0,
  }] : [], [data]);
  const manual = useMemo(() => data ? { [data.user.id]: data.manualMinutes } : {}, [data]);
  return <div className="workspace-directory-layout">
    <WorkspacePageLayout icon={<Clock3 size={18}/>} title={admin || attendancePage ? "Time & attendance" : "My Activities"}
      description={admin ? "Review staff work diaries and attendance hours." : "Review your work diary and tracked hours."}
      rightPanelLabel={admin ? "Staff directory" : "Work hours summary"} rightPanelBreakpoint="xl"
      rightPanelClassName={admin ? "xl:relative" : ""}
      leftPanel={<div>
        {error && <p role="alert" className="mb-3 text-sm text-rose-700">{error}</p>}
        {!!data?.excludedSessions && <p role="status" className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {data.excludedSessions} invalid or expired session(s) excluded from these hours.
        </p>}
        {!data && !error && <DiarySkeleton/>}
        {data && <WorkDiary entries={data.entries} members={members} manualMinutesByWorkerAndDate={manual}
          singleMember onDateChange={setDate} contextLabel={admin ? data.user.name : "My work"} />}
      </div>}
      rightPanel={<div className={admin ? "xl:absolute xl:inset-6" : "space-y-5"}>
        {!admin && <section><h2 className="font-heading text-base font-bold text-slate-900">Work hours</h2>
          <p className="mt-1 text-xs text-slate-500">Bangladesh time</p>
          <div className="mt-3 grid grid-cols-2 gap-2">{labels.map(([key, label]) => <div key={key} className="rounded-lg bg-slate-50 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-900">{data ? hours(data.metrics[key]) : "—"}</p>
          </div>)}</div>
        </section>}
        {directory}
      </div>}
    />
  </div>;
}

export function MyActivities() { return <AttendanceView/>; }
export function PersonalAttendance() { return <AttendanceView attendancePage/>; }

export function TimeAttendance() {
  const [staff, setStaff] = useState<StaffHours[]>([]);
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    void dashboardFetch("/api/attendance?directory=1", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const result = await response.json() as { staff?: StaffHours[]; viewerId?: string; error?: string };
        if (!response.ok) throw new Error(result.error || "Could not load staff.");
        if (!controller.signal.aborted) { setStaff(result.staff ?? []); setSelected(result.staff?.[0]?.id ?? ""); }
      }).catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load staff."); });
    return () => controller.abort();
  }, []);
  const filtered = staff.filter(person => person.name.toLowerCase().includes(search.toLowerCase().trim()) && (role === "ALL" || person.role === role));
  const directory = <section className="flex h-full min-h-0 flex-col">
    <h2 className="flex items-center gap-2 font-heading text-base font-bold text-slate-900"><Users size={16} className="text-primary"/>Staff directory</h2>
    <div className="mt-3 flex items-center gap-2">
    <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-slate-200 px-2">
      <Search size={15} className="text-slate-400"/>
      <input aria-label="Search staff" placeholder="Search staff" value={search} onChange={e => setSearch(e.target.value)} className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none"/>
    </div>
    <select aria-label="Filter staff by role" value={role} onChange={e => setRole(e.target.value)} className="h-9 w-28 shrink-0 rounded-md border border-slate-200 bg-white px-2 text-xs">
      <option value="ALL">All roles</option><option value="ADMIN">Admin</option><option value="EMPLOYEE">Employee</option><option value="SALESPERSON">Salesperson</option>
    </select>
    </div>
    {error && <p role="alert" className="mt-3 text-xs text-rose-700">{error}</p>}
    <div className="mt-3 min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto max-xl:max-h-[60vh]">
      {filtered.map(person => <button key={person.id} type="button" aria-pressed={selected === person.id} onClick={() => setSelected(person.id)}
        className={`w-full rounded-md px-3 py-3 text-left transition ${selected === person.id ? "bg-blue-50 text-primary" : "hover:bg-slate-50 text-slate-800"}`}>
        <span className="block text-sm font-semibold">{person.name}</span><span className="block text-xs text-slate-500">{roleLabel(person.role)}</span>
        <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] tabular-nums text-slate-600">
          <span>MTD <strong className="font-semibold">{hours(person.mtd)}</strong></span>
          <span>Today <strong className="font-semibold">{hours(person.today)}</strong></span>
        </span>
      </button>)}
      {!filtered.length && !error && (selected ? <p className="text-xs text-slate-500">No matching staff.</p> : <StaffSkeleton/>)}
    </div>
  </section>;
  return selected ? <AttendanceView key={selected} userId={selected} admin directory={directory}/> :
    <div className="workspace-directory-layout"><WorkspacePageLayout icon={<Clock3 size={18}/>} title="Time & attendance" description="Review staff work diaries and attendance hours."
      leftPanel={<p className="text-sm text-slate-500">Select a staff member to view their diary.</p>} rightPanel={directory} rightPanelLabel="Staff directory" rightPanelBreakpoint="xl"/></div>;
}
