"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Globe2, Users, X } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import type { TeamMemberRecord } from "@/features/team/team-preview-store";
import { CmsPageSkeleton } from "@/components/cms/cms-page-skeleton";

function ProfileDetail({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{value}</p></div>;
}

function TeamProfilePreview({ member, onVisibilityChange, saving }: { member?: TeamMemberRecord; onVisibilityChange: (id: string) => void; saving: boolean }) {
  if (!member) return <div className="flex min-h-72 flex-col items-center justify-center text-center text-sm text-slate-500"><span className="mb-3 flex size-10 items-center justify-center rounded-md bg-slate-50 text-slate-400"><Users size={18}/></span>Select a member to view their public profile settings.</div>;
  const initials = member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const canChangeVisibility = member.status === "Active" && member.profileComplete;
  return <div className="min-w-0 space-y-5">
    <div className="flex items-start gap-3"><span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-blue-50 text-xs font-extrabold text-primary">{member.image ? <Image src={member.image} alt="" fill unoptimized className="object-cover"/> : initials}</span><div className="min-w-0"><h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{member.name}</h2><div className="mt-2 flex flex-wrap gap-1.5"><span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{member.role}</span><span className="rounded bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">Active</span></div></div></div>
    <div className="space-y-4"><ProfileDetail label="Title" value={member.title}/><ProfileDetail label="Business email" value={member.email}/><ProfileDetail label="Employment type" value={member.employmentType}/><ProfileDetail label="Profile completion" value={member.profileComplete ? "Complete" : "Incomplete"}/><ProfileDetail label="Website visibility" value={member.publicProfile ? "Visible on public website" : "Hidden from public website"}/></div>
    <div className="border-t border-slate-100 pt-4"><button type="button" disabled={!canChangeVisibility || saving} onClick={() => onVisibilityChange(member.id)} aria-pressed={member.publicProfile} title={!member.profileComplete ? "The member must complete their profile first" : undefined} className={`inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${member.publicProfile ? "border-rose-200 bg-white text-rose-700 hover:bg-rose-50" : "border-blue-200 bg-blue-50 text-primary hover:bg-blue-100"}`}>
      {member.publicProfile ? <><X size={14}/>Hide from website</> : <><Check size={14}/>Show on website</>}
    </button></div>
  </div>;
}

export function TeamProfileDirectory() {
  const [members, setMembers] = useState<TeamMemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState("");

  useEffect(() => {
    let active = true;
    dashboardFetch("/api/team-management/directory", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { members?: TeamMemberRecord[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load team profiles.");
        if (active) setMembers(result.members ?? []);
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load team profiles."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const activeMembers = useMemo(() => members.filter((member) => member.status === "Active" && !member.removedAt), [members]);
  const selectedMember = activeMembers.find((member) => member.id === selectedId) ?? activeMembers[0];
  const publicCount = activeMembers.filter((member) => member.publicProfile).length;
  const hiddenCount = activeMembers.length - publicCount;

  async function togglePublicProfile(id: string) {
    const member = members.find((item) => item.id === id);
    if (!member || saving) return;
    setSaving(true); setError("");
    try {
      const response = await dashboardFetch(`/api/team-management/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "visibility", publicVisible: !member.publicProfile }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not save profile visibility.");
      setMembers((current) => current.map((item) => item.id === id ? { ...item, publicProfile: !member.publicProfile } : item));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save profile visibility."); }
    finally { setSaving(false); }
  }

  const columns = useMemo<DataTableColumn<TeamMemberRecord>[]>(() => [
    { id: "member", header: "Member", cell: (member) => <div className="flex min-w-0 items-center gap-2.5"><span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-blue-50 text-[10px] font-bold text-primary">{member.image ? <Image src={member.image} alt="" fill unoptimized className="object-cover"/> : member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span><span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{member.name}</span><span className="mt-0.5 block truncate text-[10px] text-slate-500">{member.title}</span></span></div>, sortValue: (member) => member.name, className: "min-w-52" },
    { id: "role", header: "Role", cell: (member) => <span className="whitespace-nowrap text-slate-600">{member.role}</span>, sortValue: (member) => member.role },
    { id: "profile", header: "Profile", cell: (member) => <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-semibold ${member.profileComplete ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{member.profileComplete ? "Complete" : "Incomplete"}</span>, sortValue: (member) => member.profileComplete ? "Complete" : "Incomplete" },
    { id: "visibility", header: "Website visibility", cell: (member) => <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold ${member.publicProfile ? "text-emerald-700" : "text-slate-500"}`}><span className={"size-1.5 rounded-full " + (member.publicProfile ? "bg-emerald-500" : "bg-slate-400")}/>{member.publicProfile ? "Visible" : member.profileComplete ? "Hidden" : "Awaiting profile"}</span>, sortValue: (member) => member.publicProfile ? "Visible" : "Hidden" },
  ], []);

  const table = <DataTable
    rows={activeMembers}
    columns={columns}
    getRowId={(member) => member.id}
    selectedRowId={selectedMember?.id}
    onRowSelect={(member) => setSelectedId(member.id)}
    getSearchText={(member) => [member.name, member.title, member.email, member.role].join(" ")}
    searchPlaceholder="Search team profiles"
    title="Team profiles"
    description={`${activeMembers.length} ${activeMembers.length === 1 ? "member" : "members"} · ${publicCount} visible · ${hiddenCount} hidden`}
    emptyTitle="No active team members"
    emptyDescription="Active workspace members will appear here when their profiles are ready."
    variant="plain"
  />;
  if (loading) return <CmsPageSkeleton team/>;

  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout
      icon={<Users size={18}/>}
      title="Team profiles"
      description="Choose which completed member profiles appear on the public Team page."
      headerAction={<Link href="/team-management" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50"><Globe2 size={14}/>Team management</Link>}
      leftPanel={table}
      rightPanel={<TeamProfilePreview member={selectedMember} saving={saving} onVisibilityChange={(id) => void togglePublicProfile(id)}/>}
      rightPanelLabel="Selected member profile"
      rightPanelClassName="flex flex-col"
    />
    {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
    <p className="rounded-md border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500">Only active members with a completed profile and public visibility enabled appear on the public Team page. Changes are saved to the database.</p>
  </div>;
}
