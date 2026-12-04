import type { WorkDiaryEntry } from "@/components/work-diary/types";

export function groupWorkDiaryEntriesByDate(entries: WorkDiaryEntry[]) {
  const grouped = new Map<string, WorkDiaryEntry[]>();
  for (const entry of entries) {
    const dayEntries = grouped.get(entry.date) ?? [];
    dayEntries.push(entry);
    grouped.set(entry.date, dayEntries);
  }
  return grouped;
}

export function aggregateWorkDiaryEntries(date: string, entries: WorkDiaryEntry[], manualMinutes = 0): WorkDiaryEntry {
  const workedMinutes = entries.reduce((total, entry) => total + entry.workedMinutes, 0);
  const activeMinutes = entries.reduce((total, entry) => total + entry.activeMinutes, 0);
  const focusMinutes = entries.reduce((total, entry) => total + entry.focusPercent * entry.activeMinutes, 0);
  return {
    date,
    workedMinutes,
    manualMinutes,
    activeMinutes,
    focusPercent: activeMinutes ? Math.round(focusMinutes / activeMinutes) : 0,
    screenshots: entries.flatMap((entry) => entry.screenshots),
    notes: entries.flatMap((entry) => entry.notes ?? []),
  };
}
