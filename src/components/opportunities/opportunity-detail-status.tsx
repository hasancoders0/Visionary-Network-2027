"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { OpportunityStatusPanel } from "@/components/opportunities/opportunity-status-panel";
import { RecordStatusSelect } from "@/components/ui/record-status-select";
import { LostOpportunityActions } from "@/components/opportunities/lost-opportunity-actions";

export function OpportunityDetailStatus({ id, status, children, enabled }: { id: string; status: string; children: ReactNode; enabled: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const options = ["Discovery", "Proposal Sent", "Negotiation", "Closed Won", "Closed Lost"];
  if (draft) return <div className="space-y-4">
    <OpportunityStatusPanel initial={draft} status={status} onRequest={(note) => {
      sessionStorage.setItem("opportunity-won-note:" + id, note);
      router.push("/opportunities/" + id + "/project-request");
    }} onSave={async (next, note) => {
      const response = await dashboardFetch("/api/workspace-records/opportunities", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: next, note }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not update status.");
      window.location.reload();
    }}/>
    <button type="button" onClick={() => setDraft("")} className="text-xs font-semibold text-slate-600">Cancel</button>
  </div>;
  return <div className="space-y-5">
    {enabled && status === "Closed Lost" && <LostOpportunityActions id={id}/>}
    {enabled && status !== "Closed Won" && status !== "Closed Lost" && <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <span className="text-xs font-semibold text-slate-600">Change status</span>
      <RecordStatusSelect value={status} options={options} label="Opportunity status" onChange={setDraft}/>
    </div>}
    {children}
  </div>;
}
