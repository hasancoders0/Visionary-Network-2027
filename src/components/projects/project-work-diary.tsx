"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useCallback, useEffect, useState } from "react";
import { WorkDiary } from "@/components/work-diary/work-diary";
import type { ProjectWorkDiarySummary, WorkDiaryEntry, WorkDiaryMemberSummary } from "@/components/work-diary/types";

type ManualMinutesByWorkerAndDate = Record<string, Record<string, number>>;

export function ProjectWorkDiary({ projectId, projectStartDate, canEditManual, onSummaryChange }: { projectId: string; projectStartDate?: string; canEditManual: boolean; onSummaryChange?: (summary: ProjectWorkDiarySummary) => void }) {
  const [entries, setEntries] = useState<WorkDiaryEntry[]>([]);
  const [members, setMembers] = useState<WorkDiaryMemberSummary[]>([]);
  const [manualMinutesByWorkerAndDate, setManualMinutesByWorkerAndDate] = useState<ManualMinutesByWorkerAndDate>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshDiary = useCallback(async () => {
    const response = await dashboardFetch(`/api/projects/${encodeURIComponent(projectId)}/work-diary`, { cache: "no-store" });
    const result = await response.json() as { entries?: WorkDiaryEntry[]; members?: WorkDiaryMemberSummary[]; manualMinutesByWorkerAndDate?: ManualMinutesByWorkerAndDate; summary?: ProjectWorkDiarySummary; error?: string };
    if (!response.ok) throw new Error(result.error ?? "Could not load saved work sessions.");
    setEntries(result.entries ?? []);
    setMembers(result.members ?? []);
    setManualMinutesByWorkerAndDate(result.manualMinutesByWorkerAndDate ?? {});
    if (result.summary) onSummaryChange?.(result.summary);
  }, [projectId, onSummaryChange]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => cancelled ? undefined : refreshDiary())
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load saved work sessions."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refreshDiary]);

  async function saveManualTime(userId: string, date: string, minutes: number) {
    const response = await dashboardFetch(`/api/projects/${encodeURIComponent(projectId)}/work-diary/manual`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, date, minutes }),
    });
    const result = await response.json() as { error?: string };
    if (!response.ok) throw new Error(result.error ?? "Could not save manual worker time.");
    await refreshDiary();
  }

  return <>
    {error && <p role="alert" className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
    {loading && <p className="mb-4 text-xs text-slate-500">Loading saved work sessions…</p>}
    <WorkDiary entries={entries} members={members} manualMinutesByWorkerAndDate={manualMinutesByWorkerAndDate} projectStartDate={projectStartDate} dailyLimitHours={8} weeklyLimitHours={52} canEditManual={canEditManual} onSaveManual={saveManualTime} />
  </>;
}
