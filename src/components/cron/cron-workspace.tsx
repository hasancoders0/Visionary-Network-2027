"use client";

import { useEffect, useState } from "react";
import { Clock3, RefreshCw, ShieldCheck } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

type Status = {
  lastRunAt: string | null; lastSuccessAt: string | null; lastStatus: "SUCCESS" | "FAILED" | null;
  lastError: string | null; cutoffDate: string | null; runCount: number;
  deletedScreenshotCount: number; deletedSessionCount: number; deletedManualEntryCount: number;
  morePending: boolean; secretConfigured: boolean;
};
const jobs = [
  { name: "Work Diary cleanup", path: "/api/cron/work-diary-cleanup", description: "Removes expired screenshots, sessions and manual entries. Project total time remains stored.", auth: "Work Diary cron secret" },
  { name: "Follow-up notifications", path: "/api/cron/follow-up-notifications", description: "Sends eligible scheduled follow-up email reminders.", auth: "Follow-up cron secret" },
  { name: "Inquiry mail", path: "/api/cron/inquiry-mail", description: "Processes queued inquiry notification emails.", auth: "Follow-up cron secret" },
  { name: "Opportunity reopens", path: "/api/cron/opportunity-reopens", description: "Reopens opportunities whose scheduled reopen time has arrived.", auth: "Work Diary cron secret" }
];
function date(value: string | null) {
  return value ? new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Dhaka" }).format(new Date(value)) : "No run recorded";
}
export function CronWorkspace() {
  const [selected, setSelected] = useState(0);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [test, setTest] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/cron/work-diary-cleanup", { cache: "no-store", signal: controller.signal })
      .then(async r => { const data = await r.json(); if (!r.ok) throw new Error(data.error); if (!controller.signal.aborted) { setStatus(data); setError(""); } })
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load status."); });
    return () => controller.abort();
  }, [refreshKey]);
  async function pretest() {
    setBusy(true); setTest("");
    try {
      const r = await fetch("/api/follow-up-pretest", { method: "POST" });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Pre-test failed.");
      setTest("SMTP: " + data.smtp + " · Due reminders: " + data.due + " · Cron secret: " + (data.cron ? "Configured" : "Missing"));
    } catch (e) { setTest(e instanceof Error ? e.message : "Pre-test failed."); }
    finally { setBusy(false); }
  }
  const job = jobs[selected];
  return <div className="workspace-directory-layout">
    <WorkspacePageLayout icon={<Clock3 size={20}/>} title="Cron jobs" description="Monitor scheduled background jobs managed through cron-job.org."
      headerAction={<button type="button" onClick={() => setRefreshKey(k => k + 1)} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-slate-50"><RefreshCw size={15}/> Refresh status</button>}
      leftPanel={<div className="space-y-3"><h2 className="font-semibold">Scheduled jobs</h2><p className="text-sm text-slate-500">Select a job to view its endpoint and available status.</p>
        {jobs.map((item, i) => <button key={item.path} type="button" aria-pressed={selected === i} onClick={() => setSelected(i)} className={`block w-full rounded-md border px-4 py-3 text-left ${selected === i ? "border-blue-200 bg-blue-50" : "border-border hover:bg-slate-50"}`}>
          <span className="block text-sm font-semibold">{item.name}</span><span className="mt-1 block text-xs text-slate-500">POST · {item.path}</span>
        </button>)}
        <p className="text-xs text-slate-500">Schedules are configured in cron-job.org. Its schedule and execution history are not connected here.</p>
      </div>}
      rightPanelLabel="Selected job details" rightPanel={<div className="space-y-4">
        <h2 className="font-semibold">{job.name}</h2><p className="text-sm leading-6 text-slate-600">{job.description}</p>
        <div><p className="text-xs text-slate-500">Endpoint</p><p className="mt-1 break-all font-mono text-xs">{job.path}</p></div>
        <div><p className="text-xs text-slate-500">Authorization</p><p className="mt-1 text-sm">{job.auth}</p></div>
        {selected === 0 && <><div className="border-t border-border pt-4"><p className="text-xs text-slate-500">Last run · Dhaka time</p><p className="mt-1 text-sm font-semibold">{date(status?.lastRunAt ?? null)}</p></div>
          <p className="text-sm">Status · {status?.lastStatus ?? "Not recorded"}</p><p className="text-sm">Last success · {date(status?.lastSuccessAt ?? null)}</p>
          <p className="text-sm">Runs · {status?.runCount ?? "—"}</p><p className="text-sm">Last removed · {status ? `${status.deletedScreenshotCount} screenshots, ${status.deletedSessionCount} sessions, ${status.deletedManualEntryCount} manual entries` : "—"}</p>
          <p className="text-sm">Cutoff · {status?.cutoffDate ?? "—"}</p>
          {status?.morePending && <p className="text-xs text-amber-700">More old records remain.</p>}
          {status && <p className="flex items-center gap-2 text-xs"><ShieldCheck size={15}/>{status.secretConfigured ? "Secret configured" : "Secret missing"}</p>}
          {status?.lastError && <p role="alert" className="text-xs text-rose-700">{status.lastError}</p>}</>}
        {selected === 1 && <><button type="button" disabled={busy} onClick={() => void pretest()} className="rounded-md border border-border px-3 py-2 text-sm">{busy ? "Testing…" : "Test email configuration"}</button>{test && <p role="status" className="text-xs">{test}</p>}</>}
        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
      </div>}
    />
  </div>;
}
