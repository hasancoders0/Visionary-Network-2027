"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Clipboard, Mail, Search, ShieldCheck, UserPlus, Users } from "lucide-react";
import { loadTeamMembers, saveTeamMembers, type TeamMemberRecord } from "@/features/team/team-preview-store";

export function TeamManagementPage({ inviteId }: { inviteId?: string }) {
  const [members, setMembers] = useState<TeamMemberRecord[]>(() => loadTeamMembers());
  const [storeReady, setStoreReady] = useState(false);
  const [query, setQuery] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMembers(loadTeamMembers());
    setStoreReady(true);
  }, []);

  useEffect(() => {
    if (storeReady) saveTeamMembers(members);
  }, [members, storeReady]);

  useEffect(() => {
    if (!inviteId) return;
    const invite = loadTeamMembers().find((member) => member.id === inviteId && member.status === "Invitation pending");
    if (!invite) return;
    const url = new URL("/accept-invite", window.location.origin);
    url.searchParams.set("invite", invite.id);
    setInviteUrl(url.toString());
    setCopied(false);
  }, [inviteId]);

  const activeMembers = members.filter((member) => member.status === "Active");
  const pendingInvites = members.filter((member) => member.status === "Invitation pending");
  const filteredMembers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return members;
    return members.filter((member) => `${member.name} ${member.email} ${member.personalEmail ?? ""} ${member.role} ${member.title}`.toLowerCase().includes(normalized));
  }, [members, query]);

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-md border border-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="max-w-2xl"><span className="inline-flex size-12 items-center justify-center rounded-md bg-blue-50 text-primary"><Users size={22} /></span><p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">People and access</p><h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Team management</h2><p className="mt-3 text-sm leading-6 text-slate-500">Invite employees and salespeople, set their workspace role, and decide whether an employee can manage the public website.</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/cms/team" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">Review public profiles<ArrowRight size={14} /></Link><Link href="/team-management/invite" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><UserPlus size={15} />Invite a member</Link></div>
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-3">
          {[{ label: "Active members", value: activeMembers.length, icon: Users, tone: "blue" }, { label: "Pending invitations", value: pendingInvites.length, icon: Mail, tone: "amber" }, { label: "Website managers", value: members.filter((member) => member.canManageSite).length, icon: ShieldCheck, tone: "green" }].map((stat) => {
            const Icon = stat.icon;
            const tone = stat.tone === "green" ? "bg-emerald-50 text-emerald-700" : stat.tone === "amber" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-primary";
            return <div key={stat.label} className="flex items-center gap-3 rounded-md border border-slate-100 bg-slate-50/70 p-4"><span className={`flex size-10 items-center justify-center rounded-md ${tone}`}><Icon size={17} /></span><div><p className="text-xl font-extrabold leading-none text-slate-950">{stat.value}</p><p className="mt-1.5 text-xs font-medium text-slate-500">{stat.label}</p></div></div>;
          })}
        </div>
      </section>

      {inviteUrl && <section className="rounded-md border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-emerald-900">Invitation prepared</p><p className="mt-1 text-xs leading-5 text-emerald-800">Email delivery is not configured. This preview link works only in this browser; secure cross-device invitations will be enabled with email and database setup.</p></div><button type="button" onClick={copyInvite} className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">{copied ? <Check size={14} /> : <Clipboard size={14} />}{copied ? "Copied" : "Copy invite link"}</button></div><p className="mt-3 break-all rounded-md bg-white/80 px-3 py-2 font-mono text-[11px] text-slate-600">{inviteUrl}</p></section>}

      <section className="overflow-hidden rounded-md border border-border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h3 className="font-heading text-base font-bold text-slate-900">Workspace members</h3><p className="mt-1 text-xs text-slate-500">Business email, role, and title are administrator-managed.</p></div><label className="relative block w-full sm:max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><span className="sr-only">Search members</span><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Search members" /></label></div>
        {filteredMembers.length ? <div className="divide-y divide-slate-100">{filteredMembers.map((member) => {
          const initials = member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
          return <article key={member.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex min-w-0 items-center gap-3"><span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-blue-50 text-xs font-extrabold text-primary">{member.image ? <Image src={member.image} alt="" fill unoptimized className="object-cover" /> : initials}</span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h4 className="truncate text-sm font-bold text-slate-900">{member.name}</h4><span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{member.role}</span><span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${member.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{member.status}</span></div><p className="mt-1 truncate text-xs text-slate-600">{member.title}</p><p className="mt-1 truncate text-[11px] text-slate-500">Business: {member.email}</p>{member.personalEmail && <p className="mt-1 truncate text-[11px] text-slate-400">Personal: {member.personalEmail}</p>}</div></div><div className="flex flex-wrap items-center gap-2 sm:justify-end">{member.role === "Employee" && <span className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold ${member.canManageSite ? "bg-blue-50 text-primary" : "bg-slate-100 text-slate-600"}`}>{member.canManageSite ? "Website manager" : "Standard access"}</span>}{member.status === "Invitation pending" && <Link href={`/accept-invite?invite=${encodeURIComponent(member.id)}`} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Preview registration<ArrowRight size={13} /></Link>}</div></article>;
        })}</div> : <div className="px-5 py-12 text-center"><p className="text-sm font-semibold text-slate-800">No matching members</p><p className="mt-1 text-xs text-slate-500">Try another search term.</p></div>}
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3"><p className="text-[11px] leading-5 text-slate-500">Members can update personal profile details. Business email, role, and title remain administrator-managed. Invite records are stored only in this browser preview until database and email services are connected.</p></div>
      </section>
    </div>
  );
}
