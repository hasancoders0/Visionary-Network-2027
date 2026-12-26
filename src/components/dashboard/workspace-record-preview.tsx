"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CircleDot, FileText, FolderKanban, UserRound } from "lucide-react";
import { RecordStatusSelect } from "@/components/ui/record-status-select";
import { OpportunityStatusPanel } from "@/components/opportunities/opportunity-status-panel";
import { LostOpportunityActions } from "@/components/opportunities/lost-opportunity-actions";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";

const detailIcons: Record<string, typeof FileText> = {
  "Created": CalendarDays, "Created at": CalendarDays, "Next follow-up": CalendarDays,
  "Lead contact": UserRound, "Client contact": UserRound, "Project": FolderKanban,
};

export function WorkspaceRecordPreview(props: { record?: WorkspaceRecord; kind: string; details: { label: string; value?: string }[]; canChangeStatus?: boolean; statusOptions?: string[]; onStatusChange?: (status: string, note?: string) => void | Promise<void> }) {
  if (!props.record) return <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select a {props.kind.toLowerCase()} to preview its details.</div>;
  return <RecordPreviewContent key={props.record.id} {...props} record={props.record}/>;
}

function RecordPreviewContent({ record, kind, details, canChangeStatus = false, statusOptions = [], onStatusChange }: { record: WorkspaceRecord; kind: string; details: { label: string; value?: string }[]; canChangeStatus?: boolean; statusOptions?: string[]; onStatusChange?: (status: string, note?: string) => void | Promise<void> }) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  if (kind === "Opportunity" && draft) return <div className="space-y-4">
    <OpportunityStatusPanel key={draft} status={record.status} initial={draft} onSave={async (status, note) => { await onStatusChange?.(status, note); setDraft(""); }}
      onRequest={(note) => { sessionStorage.setItem("opportunity-won-note:" + record.id, note); router.push("/opportunities/" + encodeURIComponent(record.id) + "/project-request"); }} />
    <button type="button" onClick={() => setDraft("")} className="text-xs font-semibold text-slate-600 hover:text-primary">Cancel</button>
  </div>;
  return <div className="min-w-0 space-y-6">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><FileText size={18} /></span>
      <div className="min-w-0 flex-1"><h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{record.title}</h2></div>
    </div>
    {kind === "Opportunity" && record.status === "Closed Lost" && canChangeStatus ? <LostOpportunityActions key={record.id} id={record.id}/> : <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Status</p><p className="mt-1 text-xs text-slate-500">{kind} progress</p></div>
      {canChangeStatus && onStatusChange && !(kind === "Opportunity" && record.status === "Closed Won") ? <RecordStatusSelect value={record.status} options={statusOptions} label={`Status for ${record.title}`} onChange={(status) => { if (status !== record.status) { if (kind === "Opportunity") setDraft(status); else void onStatusChange(status); } }} /> : <span className="text-xs font-semibold text-slate-700">{record.status}</span>}
    </div>}
    <div className="grid grid-cols-1 gap-y-4">{details.filter((detail) => Boolean(detail.value)).map(({ label, value }) => {
      const Icon = detailIcons[label] ?? CircleDot;
      return <div key={label} className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 flex min-w-0 items-center gap-2 break-words text-sm font-semibold text-slate-800"><Icon size={14} className="shrink-0 text-slate-400" />{value}</p></div>;
    })}</div>
  </div>;
}
