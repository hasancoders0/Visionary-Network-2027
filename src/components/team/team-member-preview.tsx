"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Image from "next/image";
import { useEffect, useState } from "react";
import { BriefcaseBusiness, ExternalLink, MapPin, UserRound } from "lucide-react";

type MemberProfile = {
  id: string;
  name: string | null;
  businessEmail: string | null;
  title: string | null;
  role: string;
  status: string;
  employmentType: string | null;
  image: string | null;
  phone: string | null;
  location: string | null;
  bio: string | null;
  website: string | null;
  linkedinUrl: string | null;
  facebookUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  skills: string[];
  publicIntroduction: string | null;
  publicVisible: boolean;
};

function ExternalProfileLink({ label, href }: { label: string; href: string | null }) {
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:text-primary">{label}<ExternalLink size={12} /></a>;
}

export function TeamMemberPreview({ memberId }: { memberId: string }) {
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void dashboardFetch(`/api/team-management/${encodeURIComponent(memberId)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { member?: MemberProfile; error?: string };
        if (!response.ok || !result.member) throw new Error(result.error ?? "Could not load this team profile.");
        if (!cancelled) setMember(result.member);
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load this team profile."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [memberId]);

  if (loading) return <div className="rounded-md border border-border bg-white p-6 text-sm text-slate-500">Loading team profile…</div>;
  if (!member) return <section className="rounded-md border border-border bg-white p-6 shadow-sm"><p role="alert" className="text-sm text-rose-700">{error || "This team profile is unavailable."}</p></section>;

  const name = member.name || "Team member";
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return <div className="w-full space-y-5">
    <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-blue-50 text-xl font-extrabold text-primary">{member.image ? <Image src={member.image} alt={name} fill unoptimized className="object-cover" /> : initials}</span>
        <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Team member preview</p><h1 className="mt-1 break-words font-heading text-2xl font-extrabold text-slate-950 sm:text-3xl">{name}</h1><p className="mt-1 text-sm text-slate-500">{[member.title, member.role, member.employmentType].filter(Boolean).join(" · ")}</p></div>
        <span className={`inline-flex w-fit rounded-md px-3 py-1.5 text-xs font-bold ${member.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{member.status === "ACTIVE" ? "Active" : member.status.replaceAll("_", " ").toLowerCase()}</span>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {member.businessEmail && <div className="rounded-md border border-slate-100 bg-slate-50/70 p-4"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Business email</p><p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{member.businessEmail}</p></div>}
        {member.phone && <div className="rounded-md border border-slate-100 bg-slate-50/70 p-4"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Phone</p><p className="mt-1.5 text-sm font-semibold text-slate-800">{member.phone}</p></div>}
        {member.location && <div className="rounded-md border border-slate-100 bg-slate-50/70 p-4"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Location</p><p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800"><MapPin size={13} />{member.location}</p></div>}
      </div>
    </section>

    {(member.bio || member.publicIntroduction) && <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><UserRound size={16} className="text-primary" /><h2 className="font-heading text-base font-bold text-slate-900">About</h2></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{member.publicIntroduction || member.bio}</p></section>}

    {(member.skills.length > 0 || member.website || member.linkedinUrl || member.facebookUrl || member.githubUrl || member.portfolioUrl) && <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><BriefcaseBusiness size={16} className="text-primary" /><h2 className="font-heading text-base font-bold text-slate-900">Skills and profiles</h2></div>{member.skills.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{member.skills.map((skill) => <span key={skill} className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">{skill}</span>)}</div>}<div className="mt-4 flex flex-wrap gap-2"><ExternalProfileLink label="Website" href={member.website} /><ExternalProfileLink label="LinkedIn" href={member.linkedinUrl} /><ExternalProfileLink label="Facebook" href={member.facebookUrl} /><ExternalProfileLink label="GitHub" href={member.githubUrl} /><ExternalProfileLink label="Portfolio" href={member.portfolioUrl} /></div></section>}
  </div>;
}
