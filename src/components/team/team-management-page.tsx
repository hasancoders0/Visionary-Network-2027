"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Building2, Check, Clipboard, Globe2, Mail, MapPin, Pencil, Phone, ShieldCheck, Trash2, UserPlus, Users, X } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import type { TeamMemberRecord } from "@/features/team/team-preview-store";

function TeamMemberPreview({ member, onDelete, onRestore }: { member?: TeamMemberRecord; onDelete: (member: TeamMemberRecord) => void; onRestore: (memberId: string) => void }) {
  if (!member) return <div className="flex min-h-72 flex-col items-center justify-center text-center text-sm text-slate-500"><span className="mb-3 flex size-10 items-center justify-center rounded-md bg-slate-50 text-slate-400"><Users size={18}/></span>Select a team member to view details.</div>;
  const initials = member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const isRemoved = Boolean(member.removedAt);
  return <div className="min-w-0 space-y-5">
    <div className="flex min-w-0 items-start gap-3">
      <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-blue-50 text-xs font-extrabold text-primary">{member.image ? <Image src={member.image} alt="" fill unoptimized className="object-cover"/> : initials}</span>
      <div className="min-w-0"><h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{member.name}</h2><div className="mt-2 flex flex-wrap gap-1.5"><span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{member.role}</span><span className={`rounded px-2 py-1 text-[10px] font-semibold ${isRemoved ? "bg-slate-200 text-slate-700" : member.status === "Active" ? "bg-emerald-50 text-emerald-700" : member.status === "On leave" ? "bg-amber-50 text-amber-700" : member.status === "Terminated" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}>{isRemoved ? "Removed" : member.status}</span></div></div>
    </div>
    <div className="space-y-4">
      <MemberDetail label="Business email" value={member.email} icon={Mail}/>
      <MemberDetail label="Title" value={member.title} icon={Users}/>
      <MemberDetail label="Employment type" value={member.employmentType} icon={Building2}/>
      <MemberDetail label="Phone" value={member.phone} icon={Phone}/>
      <MemberDetail label="Location" value={member.location} icon={MapPin}/>
      {member.role === "Employee" && <MemberDetail label="Website access" value={member.canManageSite ? "Website manager" : "Standard access"} icon={ShieldCheck}/>}
    </div>
    {member.bio && <div className="border-t border-slate-100 pt-4"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Profile summary</p><p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-600">{member.bio}</p></div>}
    <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
      {isRemoved ? <button type="button" onClick={() => onRestore(member.id)} className="inline-flex h-9 items-center gap-2 rounded-md border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"><Check size={13}/>Restore</button> : <>
        <Link href={`/team-management/${encodeURIComponent(member.id)}/edit`} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary"><Pencil size={13}/>Edit member</Link>
        <button type="button" onClick={() => onDelete(member)} className="inline-flex h-9 items-center gap-2 rounded-md border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"><Trash2 size={13}/>{member.status === "Invitation pending" ? "Delete invitation" : "Remove member"}</button>
      </>}
    </div>
  </div>;
}

function MemberDetail({ label, value, icon: Icon }: { label: string; value?: string; icon: typeof Users }) {
  if (!value) return null;
  return <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 flex min-w-0 items-center gap-2 break-words text-sm font-semibold text-slate-800"><Icon size={14} className="shrink-0 text-slate-400"/>{value}</p></div>;
}

export function TeamManagementPage({ inviteId }: { inviteId?: string }) {
  const [members, setMembers] = useState<TeamMemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const inviteUrl = inviteId?.startsWith("https://") || inviteId?.startsWith("http://") ? inviteId : "";
  const [copied, setCopied] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TeamMemberRecord | null>(null);
  const [showRemoved, setShowRemoved] = useState(false);
  const [selectedId, setSelectedId] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadDirectory() {
      try {
        const response = await dashboardFetch("/api/team-management/directory", { cache: "no-store" });
        const result = await response.json() as { members?: TeamMemberRecord[]; error?: string };
        if (!response.ok || !result.members) throw new Error(result.error || "Could not load team members.");
        if (!cancelled) { setMembers(result.members); setLoadError(""); }
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Could not load team members.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadDirectory();
    return () => { cancelled = true; };
  }, []);
  const removedCount = members.filter((member) => member.removedAt).length;
  const visibleMembers = useMemo(() => members.filter((member) => showRemoved || !member.removedAt), [members, showRemoved]);
  const selectedMember = visibleMembers.find((member) => member.id === selectedId) ?? visibleMembers[0];

  async function copyInvite() {
    try { await navigator.clipboard.writeText(inviteUrl); setCopied(true); }
    catch { setCopied(false); }
  }

  async function deleteMember() {
    if (!deleteTarget) return;
    try {
      const response = await dashboardFetch(`/api/team-management/${encodeURIComponent(deleteTarget.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "remove" }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not remove this member.");
      setMembers((current) => current.map((member) => member.id === deleteTarget.id ? { ...member, statusBeforeRemoval: member.status, status: "Terminated", removedAt: new Date().toISOString() } : member));
      setDeleteTarget(null);
      setActionError("");
    } catch (error) { setActionError(error instanceof Error ? error.message : "Could not remove this member."); }
  }

  async function restoreMember(memberId: string) {
    try {
      const response = await dashboardFetch(`/api/team-management/${encodeURIComponent(memberId)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "restore" }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not restore this member.");
      setMembers((current) => current.map((member) => member.id === memberId ? { ...member, status: member.status === "Invitation pending" ? "Invitation pending" : member.statusBeforeRemoval ?? "Active", removedAt: undefined, statusBeforeRemoval: undefined } : member));
      setActionError("");
    } catch (error) { setActionError(error instanceof Error ? error.message : "Could not restore this member."); }
  }

  const columns = useMemo<DataTableColumn<TeamMemberRecord>[]>(() => [
    { id: "member", header: "Member", cell: (member) => <div className="flex min-w-0 items-center gap-2.5"><span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-blue-50 text-[10px] font-bold text-primary">{member.image ? <Image src={member.image} alt="" fill unoptimized className="object-cover"/> : member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span><span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{member.name}</span><span className="mt-0.5 block truncate text-[10px] text-slate-500">{member.title}</span></span></div>, sortValue: (member) => member.name, className: "min-w-52" },
    { id: "role", header: "Role", cell: (member) => <span className="whitespace-nowrap text-slate-600">{member.role}</span>, sortValue: (member) => member.role },
    { id: "status", header: "Status", cell: (member) => <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-semibold ${member.removedAt ? "bg-slate-200 text-slate-700" : member.status === "Active" ? "bg-emerald-50 text-emerald-700" : member.status === "On leave" ? "bg-amber-50 text-amber-700" : member.status === "Terminated" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}>{member.removedAt ? "Removed" : member.status}</span>, sortValue: (member) => member.removedAt ? "Removed" : member.status },
    { id: "actions", header: "Actions", cell: (member) => !member.removedAt ? <Link href={`/team-management/${encodeURIComponent(member.id)}/edit`} aria-label={`Edit ${member.name}`} title="Edit member" className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary"><Pencil size={14}/></Link> : <span className="text-slate-300">—</span>, className: "w-20 text-center" },
  ], []);

  const table = <DataTable
    rows={visibleMembers}
    columns={columns}
    getRowId={(member) => member.id}
    selectedRowId={selectedMember?.id}
    onRowSelect={(member) => setSelectedId(member.id)}
    getSearchText={(member) => [member.name, member.email, member.personalEmail, member.role, member.title, member.employmentType].filter(Boolean).join(" ")}
    searchPlaceholder="Search team members"
    title="Team directory"
    description={`${visibleMembers.length} ${visibleMembers.length === 1 ? "member" : "members"} in your workspace`}
    toolbarLeadingAction={<button type="button" onClick={() => setShowRemoved((current) => !current)} className="h-10 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">{showRemoved ? "Hide removed" : `Show removed (${removedCount})`}</button>}
    emptyTitle="No team members yet"
    emptyDescription="Invite a member to add them to your workspace."
    variant="plain"
  />;

  return <div className="workspace-directory-layout space-y-5">
    {inviteUrl && <section className="rounded-md border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-emerald-900">Invitation sent</p><p className="mt-1 text-xs leading-5 text-emerald-800">The invitation email was sent from the workspace mailbox. This secure link can also be copied and shared; it expires in seven days and works once.</p></div><button type="button" onClick={copyInvite} className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">{copied ? <Check size={14}/> : <Clipboard size={14}/>}{copied ? "Copied" : "Copy invite link"}</button></div><p className="mt-3 break-all rounded-md bg-white/80 px-3 py-2 font-mono text-[11px] text-slate-600">{inviteUrl}</p></section>}
    <WorkspacePageLayout
      icon={<Users size={18}/>}
      title="Team management"
      description="Manage workspace members, roles, invitations, and access."
      headerAction={<div className="flex flex-wrap gap-2"><Link href="/cms/team" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><Globe2 size={14}/>Public profiles</Link><Link href="/team-management/invite" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><UserPlus size={15}/>Invite member</Link></div>}
      leftPanel={<>{loadError && <p role="alert" className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">{loadError}</p>}{actionError && <p role="alert" className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">{actionError}</p>}{loading ? <p className="p-4 text-sm text-slate-500">Loading team members…</p> : table}</>}
      rightPanel={<TeamMemberPreview member={selectedMember} onDelete={setDeleteTarget} onRestore={restoreMember}/>}
      rightPanelLabel="Selected team member details"
      rightPanelClassName="flex flex-col"
    />
    <p className="rounded-md border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500">Team members are managed in the workspace database.</p>
    {deleteTarget && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null); }}><section role="dialog" aria-modal="true" aria-labelledby="delete-member-title" className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between gap-4"><div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-600"><Trash2 size={18}/></div><button type="button" onClick={() => setDeleteTarget(null)} aria-label="Close dialog" className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={18}/></button></div><h3 id="delete-member-title" className="mt-4 font-heading text-lg font-bold text-slate-900">{deleteTarget.status === "Invitation pending" ? "Delete this invitation?" : "Remove this team member?"}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{deleteTarget.status === "Invitation pending" ? <>The invitation for <span className="font-semibold text-slate-800">{deleteTarget.name}</span> ({deleteTarget.personalEmail}) will be removed and its preview link will stop working.</> : <>Access for <span className="font-semibold text-slate-800">{deleteTarget.name}</span> will be revoked and the member hidden from the normal list. Project and task history will be preserved.</>}</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setDeleteTarget(null)} className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</button><button type="button" onClick={deleteMember} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-rose-600 px-4 text-xs font-bold text-white transition hover:bg-rose-700"><Trash2 size={14}/>{deleteTarget.status === "Invitation pending" ? "Delete invitation" : "Delete member"}</button></div></section></div>}
  </div>;
}
