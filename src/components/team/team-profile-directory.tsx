"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Globe2, Search, Users, X } from "lucide-react";
import { loadTeamMembers, saveTeamMembers } from "@/features/team/team-preview-store";

export function TeamProfileDirectory() {
  const [members, setMembers] = useState(() => loadTeamMembers());
  const [query, setQuery] = useState("");
  const [storeReady, setStoreReady] = useState(false);

  useEffect(() => {
    setMembers(loadTeamMembers());
    setStoreReady(true);
  }, []);

  useEffect(() => {
    if (storeReady) saveTeamMembers(members);
  }, [members, storeReady]);
  const activeMembers = useMemo(() => members.filter((member) => member.status === "Active"), [members]);
  const visibleMembers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return activeMembers;
    return activeMembers.filter((member) => `${member.name} ${member.title} ${member.email}`.toLowerCase().includes(normalizedQuery));
  }, [activeMembers, query]);
  const publicCount = activeMembers.filter((member) => member.publicProfile).length;
  const hiddenCount = activeMembers.length - publicCount;

  function togglePublicProfile(id: string) {
    setMembers((current) => current.map((member) => member.id === id ? { ...member, publicProfile: !member.publicProfile } : member));
  }

  return (
    <div className="space-y-6">
      <section className="rounded-md border border-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="max-w-2xl">
            <span className="inline-flex size-12 items-center justify-center rounded-md bg-blue-50 text-primary"><Users size={22} /></span>
            <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Public team directory</p>
            <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Team profiles</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">Review workspace members and choose who appears on the public Team page. Members update their own profile details from My Profile.</p>
          </div>
          <Link href="/team-management" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50">Manage invitations<ArrowUpRight size={14} /></Link>
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-3">
          {[
            { label: "Workspace members", value: activeMembers.length, icon: Users, tone: "blue" },
            { label: "Shown on public site", value: publicCount, icon: Globe2, tone: "green" },
            { label: "Not shown", value: hiddenCount, icon: X, tone: "amber" },
          ].map((stat) => {
            const Icon = stat.icon;
            const tone = stat.tone === "green" ? "bg-emerald-50 text-emerald-700" : stat.tone === "amber" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-primary";
            return <div key={stat.label} className="flex items-center gap-3 rounded-md border border-slate-100 bg-slate-50/70 p-4"><span className={`flex size-10 items-center justify-center rounded-md ${tone}`}><Icon size={17} /></span><div><p className="text-xl font-extrabold leading-none text-slate-950">{stat.value}</p><p className="mt-1.5 text-xs font-medium text-slate-500">{stat.label}</p></div></div>;
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-md border border-border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div><h3 className="font-heading text-base font-bold text-slate-900">Workspace directory</h3><p className="mt-1 text-xs text-slate-500">Registered workspace members, including the admin account, appear here. Pending invitations are in Team Management.</p></div>
          <label className="relative block w-full sm:max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><span className="sr-only">Search team members</span><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Search name, role, or email" /></label>
        </div>

        {visibleMembers.length > 0 ? <div className="divide-y divide-slate-100">
          {visibleMembers.map((member) => {
            const initials = member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
            return <article key={member.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-blue-50 text-xs font-extrabold text-primary">{member.image ? <Image src={member.image} alt="" fill unoptimized className="object-cover" /> : initials}</span>
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h4 className="truncate text-sm font-bold text-slate-900">{member.name}</h4><span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{member.role}</span><span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${member.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{member.status}</span></div><p className="mt-1 truncate text-xs text-slate-600">{member.title}</p><p className="mt-1 truncate text-[11px] text-slate-400">{member.email}</p></div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-semibold ${member.publicProfile ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}><span className={`size-1.5 rounded-full ${member.publicProfile ? "bg-emerald-500" : "bg-slate-400"}`} />{member.publicProfile ? "Visible on website" : member.status !== "Active" ? "Awaiting registration" : !member.profileComplete ? "Profile incomplete" : "Hidden from website"}</span>
                <button type="button" disabled={member.status !== "Active" || !member.profileComplete} onClick={() => togglePublicProfile(member.id)} aria-pressed={member.publicProfile} title={member.status !== "Active" ? "Visibility can be changed after registration" : !member.profileComplete ? "The member must complete their profile first" : undefined} className={`inline-flex h-9 min-w-40 items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${member.publicProfile ? "border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700" : "border-blue-200 bg-blue-50 text-primary hover:bg-blue-100"}`}>
                  {member.publicProfile ? <><X size={14} />Hide from website</> : <><Check size={14} />Show on website</>}
                </button>
              </div>
            </article>;
          })}
        </div> : <div className="px-5 py-12 text-center"><p className="text-sm font-semibold text-slate-800">No team members found</p><p className="mt-1 text-xs text-slate-500">Try a different name, role, or email.</p></div>}

        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3"><p className="text-[11px] leading-5 text-slate-500">Only members marked “Visible on website” will appear on the public Team page. Changes are a local preview until the database is connected.</p></div>
      </section>
    </div>
  );
}
