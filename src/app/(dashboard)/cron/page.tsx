"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock3, Database, RefreshCw, ShieldAlert } from "lucide-react";

type CronStatus = {
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  lastStatus: "SUCCESS" | "FAILED" | null;
  lastError: string | null;
  cutoffDate: string | null;
  runCount: number;
  deletedScreenshotCount: number;
  deletedSessionCount: number;
  deletedManualEntryCount: number;
  morePending: boolean;
  secretConfigured: boolean;
};

function dhakaDate(value: string | null) {
  return value ? new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Dhaka" }).format(new Date(value)) : "No run recorded yet";
}

export default function CronPage() {
  const [status, setStatus] = useState<CronStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/cron/work-diary-cleanup", { cache: "no-store" });
      const result = await response.json() as CronStatus & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load cron status.");
      setStatus(result);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load cron status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const statusLabel = status?.lastStatus === "SUCCESS" ? "Last run succeeded" : status?.lastStatus === "FAILED" ? "Last run failed" : "Waiting for first run";
  const statusColor = status?.lastStatus === "SUCCESS" ? "text-emerald-700" : status?.lastStatus === "FAILED" ? "text-rose-700" : "text-amber-700";

  return <div className="mx-auto max-w-4xl space-y-5">
    <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><Clock3 size={20} /></span><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">System</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-slate-950">Cron</h1><p className="mt-1 text-sm leading-5 text-slate-500">Status for scheduled Work Diary cleanup.</p></div></div>
      {error && <p role="alert" className="mt-5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      <div className="mt-5 flex items-center justify-between gap-3 rounded-md bg-slate-50 px-4 py-3"><p className={`flex items-center gap-2 text-sm font-semibold ${statusColor}`}>{status?.lastStatus === "FAILED" ? <ShieldAlert size={16} /> : <CheckCircle2 size={16} />}{loading && !status ? "Checking cron status…" : statusLabel}</p><button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={13} className={loading ? "animate-spin" : ""} />Refresh</button></div>
      {status && <>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-slate-100 p-4"><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Last run (Dhaka time)</dt><dd className="mt-2 text-sm font-semibold text-slate-900">{dhakaDate(status.lastRunAt)}</dd></div>
          <div className="rounded-md border border-slate-100 p-4"><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Last successful run</dt><dd className="mt-2 text-sm font-semibold text-slate-900">{dhakaDate(status.lastSuccessAt)}</dd></div>
          <div className="rounded-md border border-slate-100 p-4"><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Records removed on last run</dt><dd className="mt-2 text-sm font-semibold text-slate-900">{status.deletedScreenshotCount} screenshots · {status.deletedSessionCount} sessions · {status.deletedManualEntryCount} manual entries</dd></div>
          <div className="rounded-md border border-slate-100 p-4"><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Cleanup cutoff</dt><dd className="mt-2 text-sm font-semibold text-slate-900">{status.cutoffDate ?? "Not run yet"}{status.morePending ? " · More old records remain" : ""}</dd></div>
        </dl>
        <p className={`mt-4 flex items-center gap-2 text-xs font-medium ${status.secretConfigured ? "text-emerald-700" : "text-amber-700"}`}><CheckCircle2 size={14} />{status.secretConfigured ? "Cron endpoint secret is configured." : "Set CRON_WORK_DIARY_SECRET in the cPanel app environment and restart it."}</p>
        {status.lastError && <p role="alert" className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">Latest error: {status.lastError}</p>}
      </>}
    </section>

    <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3"><Database size={18} className="mt-0.5 text-primary" /><div><h2 className="text-sm font-bold text-slate-900">Cleanup rule</h2><p className="mt-2 text-sm leading-6 text-slate-600">The job removes Work Diary screenshots from Backblaze B2, old work sessions, and manual time entries before the first day of last month. For example, in December it removes October and older records while keeping November and December. The Project total time remains stored on each Project.</p><p className="mt-2 text-xs text-slate-500">The job only runs when cron-job.org sends the authorized POST request. This page does not run cleanup.</p></div></div>
    </section>
  </div>;
}
