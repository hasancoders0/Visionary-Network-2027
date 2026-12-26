"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Clock3, Mail, MessageCircle } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import type { FollowUpRecord } from "@/features/follow-ups/follow-up-types";

function displayDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
function label(value: string) {
  return value.toLowerCase().replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
}
function displayStatus(item: FollowUpRecord) {
  if (item.status === "SENT") return "NOTIFIED";
  if (item.status === "SCHEDULED") return new Date(item.dueAt).getTime() <= Date.now() ? "OVERDUE" : "UPCOMING";
  return item.status;
}
function Detail({ name, value }: { name: string; value?: string }) {
  return value ? <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{name}</p><p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{value}</p></div> : null;
}

export function FollowUpsPage({ personal }: { personal: boolean }) {
  const [records, setRecords] = useState<FollowUpRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [filter, setFilter] = useState("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void dashboardFetch("/api/follow-ups" + (personal ? "?personal=1" : ""), { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json() as { records?: FollowUpRecord[]; error?: string };
        if (!response.ok) throw new Error(result.error || "Could not load follow-ups.");
        if (!controller.signal.aborted) setRecords(result.records ?? []);
      }).catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load follow-ups."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [personal]);

  const [, setClock] = useState(0);
  useEffect(() => { const timer = window.setInterval(() => setClock(Date.now()), 60_000); return () => window.clearInterval(timer); }, []);
  const visible = records.filter((item) => filter === "ALL" || (filter === "ACTIVE" ? ["UPCOMING", "OVERDUE", "FAILED", "NOTIFIED"].includes(displayStatus(item)) : displayStatus(item) === filter));
  const selected = visible.find((item) => item.id === selectedId) ?? visible[0];
  async function updateStatus(status: string) {
    if (!selected || saving || selected.status !== "SCHEDULED") return;
    setSaving(true);
    setError("");
    try {
      const response = await dashboardFetch("/api/follow-ups", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: selected.id, status }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not update follow-up.");
      setRecords((current) => current.map((item) => item.id === selected.id ? { ...item, status } : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update follow-up.");
    } finally { setSaving(false); }
  }
  const columns: DataTableColumn<FollowUpRecord>[] = [
    { id: "title", header: "Follow-up", cell: (item) => <span className="font-semibold text-slate-900">{item.title}</span>, sortValue: (item) => item.title },
    { id: "due", header: "Due", cell: (item) => <span className="whitespace-nowrap text-slate-600">{displayDate(item.dueAt)}</span>, sortValue: (item) => item.dueAt },
    { id: "channel", header: "Channel", cell: (item) => <span className="inline-flex items-center gap-1.5 text-slate-600">{item.channel === "WHATSAPP" ? <MessageCircle size={14}/> : <Mail size={14}/>} {item.channel === "WHATSAPP" ? "WhatsApp" : "Email"}</span>, sortValue: (item) => item.channel },
    { id: "status", header: "Status", cell: (item) => <span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-semibold text-primary">{label(displayStatus(item))}</span>, sortValue: (item) => item.status },
  ];
  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout icon={<Clock3 size={18}/>} title={personal ? "My Follow-ups" : "Follow-ups"} description={personal ? "Review reminders assigned to you." : "Review scheduled follow-ups and their related opportunities."} rightPanelLabel="Selected follow-up details"
      leftPanel={<DataTable rows={visible} columns={columns} getRowId={(item) => item.id} selectedRowId={selected?.id} onRowSelect={(item) => setSelectedId(item.id)}
        getSearchText={(item) => [item.title, item.contactName, item.ownerName, item.status, item.opportunity?.service].join(" ")}
        title="Follow-ups directory" description={loading ? undefined : visible.length + " follow-ups"} loading={loading} variant="plain" searchPlaceholder="Search follow-ups"
        emptyTitle="No follow-ups found" emptyDescription="Follow-ups created with opportunities will appear here."
        toolbarLeadingAction={<select aria-label="Filter follow-up status" value={filter} onChange={(event) => setFilter(event.target.value)} className="h-10 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700">{[["ACTIVE", "Active"], ["UPCOMING", "Upcoming"], ["NOTIFIED", "Notified"], ["OVERDUE", "Overdue"], ["FAILED", "Failed"], ["COMPLETED", "Completed"], ["CANCELLED", "Cancelled"], ["ALL", "All statuses"]].map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>}/>}
      rightPanel={selected ? <div className="space-y-6">
        <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-primary">Follow-up details</p><h2 className="mt-1 font-heading text-lg font-bold text-slate-950">{selected.title}</h2></div>
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p><p className="mt-1 text-xs text-slate-500">Follow-up progress</p></div>
          {selected.status === "SCHEDULED" ? <select aria-label="Update follow-up status" disabled={saving} value={selected.status} onChange={(event) => void updateStatus(event.target.value)} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold"><option value="SCHEDULED">{label(displayStatus(selected))}</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select> : <span className="text-xs font-semibold">{label(displayStatus(selected))}</span>}
        </div>
        <div className="space-y-4"><Detail name="Due" value={displayDate(selected.dueAt)}/><Detail name="Contact" value={selected.contactName}/><Detail name="Email" value={selected.contactEmail}/><Detail name="Phone" value={selected.contactPhone}/><Detail name="Assigned to" value={selected.ownerName}/><Detail name="Channel" value={selected.channel === "WHATSAPP" ? "WhatsApp" : "Email"}/></div>
        {selected.projectId && <Link href={"/projects/" + selected.projectId} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white">View project <ArrowUpRight size={14}/></Link>}
        {selected.opportunity && <div className="space-y-4 border-t border-slate-200 pt-5"><h3 className="text-sm font-bold text-slate-900">Opportunity</h3><Detail name="Service" value={selected.opportunity.service}/><Detail name="Stage" value={label(selected.opportunity.stage)}/><Detail name="Estimated value" value={selected.opportunity.currency + " " + selected.opportunity.value}/><Link href={"/opportunities/" + selected.opportunity.id} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-bold text-primary">View opportunity <ArrowUpRight size={14}/></Link></div>}
      </div> : <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select a follow-up to view its details.</div>}
    />
    {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <p className="rounded-md border border-border bg-white px-4 py-3 text-xs text-slate-500">Email reminders are delivered by the scheduled notification job. WhatsApp delivery is not connected.</p>
  </div>;
}
