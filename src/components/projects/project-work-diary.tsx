"use client";

import { useEffect, useState } from "react";
import { WorkDiary } from "@/components/work-diary/work-diary";
import type { WorkDiaryEntry, WorkDiaryHourlyActivity } from "@/components/work-diary/types";

export type ProjectWorkDiaryMember = { id: string; name: string };

function demoHourlyActivity(entry: WorkDiaryEntry): WorkDiaryHourlyActivity[] {
  if (!entry.workedMinutes) return [];
  const seed = [...`${entry.date}:${entry.employeeId ?? ""}:${entry.employeeName ?? "member"}`].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) >>> 0, 7);
  return Array.from({ length: 9 }, (_, index) => ({
    hour: `${String(index + 9).padStart(2, "0")}:00`,
    keyboardPercent: 35 + ((seed + (index + 1) * 19) % 66),
    mousePercent: 25 + ((seed * 3 + (index + 1) * 27) % 76),
  }));
}

export function ProjectWorkDiary({ projectId, projectStartDate, teamMembers, canEditManual }: { projectId: string; projectStartDate?: string; teamMembers: ProjectWorkDiaryMember[]; canEditManual: boolean }) {
  const [entries, setEntries] = useState<WorkDiaryEntry[]>([]);
  const [manualMinutesByDate, setManualMinutesByDate] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetch(`/api/projects/${encodeURIComponent(projectId)}/work-diary`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { entries?: WorkDiaryEntry[]; manualMinutesByDate?: Record<string, number>; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load saved work sessions.");
        if (!cancelled) {
          setEntries((result.entries ?? []).map((entry) => ({ ...entry, hourlyActivity: demoHourlyActivity(entry) })));
          setManualMinutesByDate(result.manualMinutesByDate ?? {});
        }
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load saved work sessions."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [projectId]);

  return <>
    {error && <p role="alert" className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
    {loading && <p className="mb-4 text-xs text-slate-500">Loading saved work sessions…</p>}
    <WorkDiary
      entries={entries}
      assignedEmployeeCount={teamMembers.length}
      projectStartDate={projectStartDate}
      dailyLimitHours={8}
      weeklyLimitHours={52}
      retentionMonths={2}
      canEditManual={canEditManual}
      initialManualMinutesByDate={manualMinutesByDate}
      onSaveManual={async (date, minutes) => {
        const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/work-diary/manual`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date, minutes }),
        });
        const result = await response.json() as { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not save manual project hours.");
        setManualMinutesByDate((current) => ({ ...current, [date]: minutes }));
      }}
    />
  </>;
}
