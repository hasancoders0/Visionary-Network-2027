"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState } from "react";
import Link from "next/link";

export function ProjectReviewActions({ projectId, admin }: { projectId: string; admin: boolean }) {
  const [data, setData] = useState<{ opportunityId: string | null; revisionRequested: boolean; feedback: string | null } | null>(null);
  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void dashboardFetch("/api/project-review?projectId=" + encodeURIComponent(projectId), { signal: controller.signal, cache: "no-store" })
      .then(async (r) => { if (r.ok) { const result = await r.json() as typeof data; if (!controller.signal.aborted) setData(result); } })
      .catch(() => {});
    return () => controller.abort();
  }, [projectId]);
  async function requestChanges() {
    setSaving(true); setError("");
    try {
      const r = await dashboardFetch("/api/project-review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId, feedback }) });
      const result = await r.json() as { error?: string };
      if (!r.ok) throw new Error(result.error || "Could not request revision.");
      setData((current) => current ? { ...current, revisionRequested: true, feedback } : current);
      setEditing(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not request revision."); }
    finally { setSaving(false); }
  }
  if (!data?.opportunityId) return null;
  if (data.revisionRequested) return <div className="mt-5 space-y-3 border-t border-slate-200 pt-5">
    <h3 className="text-sm font-bold">Revision requested</h3><p className="whitespace-pre-wrap text-sm text-slate-600">{data.feedback}</p>
    <Link href={"/opportunities/" + data.opportunityId + "/project-request"} className="block text-xs font-semibold text-primary">Revise project request</Link>
  </div>;
  if (!admin) return null;
  return <div className="mt-5 space-y-3 border-t border-slate-200 pt-5">
    {editing ? <form onSubmit={(e) => { e.preventDefault(); void requestChanges(); }} className="space-y-3">
      <label className="block text-xs font-semibold">What needs to change?<textarea required maxLength={5000} rows={4} value={feedback} onChange={(e) => setFeedback(e.target.value)} className="mt-2 w-full rounded-md border border-slate-200 p-3 text-sm"/></label>
      {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
      <button disabled={saving || !feedback.trim()} className="h-10 w-full rounded-md bg-primary text-xs font-bold text-white">{saving ? "Sending…" : "Send revision request"}</button>
      <button type="button" onClick={() => setEditing(false)} className="text-xs">Cancel</button>
    </form> : <button type="button" onClick={() => setEditing(true)} className="h-10 w-full rounded-md border border-slate-200 text-xs font-semibold">Request revision</button>}
  </div>;
}
