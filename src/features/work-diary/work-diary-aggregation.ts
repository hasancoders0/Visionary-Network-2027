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
  return {
    date,
    workedMinutes,
    manualMinutes,
    screenshots: entries.flatMap((entry) => entry.screenshots),
    timeRanges: entries.flatMap((entry) => entry.timeRanges ?? []),
    notes: entries.flatMap((entry) => entry.notes ?? []),
  };
}
