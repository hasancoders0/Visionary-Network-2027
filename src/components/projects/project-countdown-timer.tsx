"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

type TimerMode = "starts" | "remaining" | "late" | "completed";
type Duration = { days: number; hours: number; minutes: number };

type ProjectCountdownTimerProps = {
  startDate?: string;
  completionDate?: string;
  completedAt?: string;
  status: string;
  headerAction?: ReactNode;
  trailingAction?: ReactNode;
  showTimezone?: boolean;
};

function bangladeshMidnight(dateValue: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return null;
  return Date.UTC(year, month - 1, day) - 6 * 60 * 60 * 1000;
}

function durationParts(milliseconds: number): Duration {
  const totalMinutes = Math.floor(Math.max(0, milliseconds) / 60_000);
  return {
    days: Math.floor(totalMinutes / (24 * 60)),
    hours: Math.floor((totalMinutes % (24 * 60)) / 60),
    minutes: totalMinutes % 60,
  };
}

function TimerUnit({ value, label }: { value: number; label: string }) {
  return <div className="min-w-0"><p className="font-heading text-2xl font-bold tabular-nums text-slate-950">{String(value).padStart(2, "0")}</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[.1em] text-slate-400">{label}</p></div>;
}

export function ProjectCountdownTimer({ startDate, completionDate, completedAt, status, headerAction, trailingAction, showTimezone = true }: ProjectCountdownTimerProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const start = startDate ? bangladeshMidnight(startDate) : null;
  const dueDay = completionDate ? bangladeshMidnight(completionDate) : null;
  const deadline = dueDay === null ? null : dueDay + 24 * 60 * 60 * 1000 - 1;
  const isCompleted = status.trim().toLowerCase() === "completed";
  const actualCompletion = completedAt ? Date.parse(completedAt) : Number.NaN;

  let mode: TimerMode = "remaining";
  let elapsed = 0;
  let heading = "Time remaining";
  if (isCompleted) {
    mode = "completed";
    heading = "Completed in";
    elapsed = start !== null && Number.isFinite(actualCompletion) ? actualCompletion - start : 0;
  } else if (now !== null && start !== null && now < start) {
    mode = "starts";
    heading = "Starts in";
    elapsed = start - now;
  } else if (now !== null && deadline !== null && now > deadline) {
    mode = "late";
    heading = "Late by";
    elapsed = now - deadline;
  } else if (now !== null && deadline !== null) {
    elapsed = deadline - now;
  }

  const validRange = start !== null && deadline !== null;
  const validCompletion = !isCompleted || Number.isFinite(actualCompletion);
  const duration = durationParts(elapsed);
  const tone = mode === "late" ? "text-rose-700" : mode === "completed" ? "text-emerald-700" : "text-primary";

  return <section aria-live="polite" className="border-b border-slate-200 pb-5">
    <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-bold text-slate-900">Project countdown</h2>{headerAction ?? (showTimezone && <span className="text-[10px] font-medium text-slate-400">UTC+6</span>)}</div>
    {validRange && validCompletion ? <div className="mt-3">
      <p className={`text-xs font-semibold ${tone}`}>{now === null ? "Calculating…" : heading}</p>
      <div className="mt-2 flex w-full items-center gap-4 sm:gap-6">
        <TimerUnit value={duration.days} label="Days" />
        <span aria-hidden="true" className="h-8 border-l border-slate-200" />
        <TimerUnit value={duration.hours} label="Hours" />
        <span aria-hidden="true" className="h-8 border-l border-slate-200" />
        <TimerUnit value={duration.minutes} label="Minutes" />
        {trailingAction && <div className="ml-auto">{trailingAction}</div>}
      </div>
    </div> : <div className="mt-2 flex items-center justify-between gap-3"><p className="text-xs leading-5 text-slate-500">Add the project start and completion dates to show its timer.</p>{trailingAction}</div>}
  </section>;
}
