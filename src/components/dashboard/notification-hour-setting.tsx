"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState } from "react";
import { HourPicker } from "@/components/ui/hour-picker";
import { isNotificationHour } from "@/features/follow-ups/notification-hour";

export function NotificationHourSetting() {
  const [hour, setHour] = useState(9);
  const [savedHour, setSavedHour] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void dashboardFetch("/api/notification-preferences", { cache: "no-store", signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error(); return response.json(); })
      .then((data: { hour: number }) => { if (isNotificationHour(data.hour)) { setHour(data.hour); setSavedHour(data.hour); } })
      .catch(() => { if (!controller.signal.aborted) setMessage("Could not load your reminder time."); });
    return () => controller.abort();
  }, []);
  async function save() {
    setBusy(true); setMessage("");
    try {
      const response = await dashboardFetch("/api/notification-preferences", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hour }) });
      if (!response.ok) throw new Error();
      setSavedHour(hour); setMessage("Reminder time saved.");
    } catch { setMessage("Could not save your reminder time."); }
    finally { setBusy(false); }
  }
  return <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
    <h3 className="font-heading text-base font-bold text-slate-900">Daily reminder time</h3>
    <p className="mt-1 text-xs text-slate-500">Default hour for new follow-ups assigned to you. Bangladesh time.</p>
    <div className="mt-4 flex flex-wrap items-end gap-3">
      <div className="space-y-2"><p className="text-xs font-semibold text-slate-700">Preferred hour</p><HourPicker value={hour} disabled={savedHour === null || busy} onChange={value => { setHour(value); setMessage(""); }}/></div>
      <button type="button" disabled={busy || savedHour === null || hour === savedHour} onClick={() => void save()} className="h-10 rounded-md bg-primary px-4 text-xs font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Save time"}</button>
    </div>
    {message && <p role="status" className="mt-2 text-xs text-slate-600">{message}</p>}
  </section>;
}
