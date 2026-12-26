"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { defaultFollowUpDates } from "@/features/follow-ups/follow-up-types";

const field = "mt-2 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm";
export function LostOpportunityActions({ id }: { id: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"" | "now" | "schedule">("");
  const [scheduled, setScheduled] = useState("");
  const [when, setWhen] = useState("");
  const [dates, setDates] = useState(() => defaultFollowUpDates().map((d) => d.date));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    void dashboardFetch("/api/opportunity-lifecycle?id=" + encodeURIComponent(id), { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load reopening schedule.");
        const data = await response.json() as { reopenAt: string | null; reopenNote: string | null; reopenDates: string[] | null };
        if (controller.signal.aborted) return;
        setScheduled(data.reopenAt ?? "");
        if (data.reopenAt) {
          const dhaka = new Date(new Date(data.reopenAt).getTime() + 21600000).toISOString().slice(0, 16);
          setWhen(dhaka); setNote(data.reopenNote ?? ""); setDates(data.reopenDates ?? []);
        }
      }).catch((e: unknown) => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load schedule."); });
    return () => controller.abort();
  }, [id]);
  async function send(action: "now" | "schedule" | "cancel") {
    setBusy(true); setError("");
    try {
      const response = await dashboardFetch("/api/opportunity-lifecycle", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, note, reopenAt: when, dates }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not update reopening.");
      setMode("");
      if (action === "now") { window.location.reload(); return; }
      setScheduled(action === "cancel" ? "" : new Date(when + ":00+06:00").toISOString());
      if (action === "cancel") setNote("");
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update reopening."); }
    finally { setBusy(false); }
  }
  if (mode) return <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void send(mode); }}>
    <h2 className="font-bold text-slate-900">{mode === "now" ? "Reopen opportunity" : "Schedule reopening"}</h2>
    {mode === "schedule" && <label className="block text-xs font-semibold">Reopen at · Bangladesh time<input required type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={field}/></label>}
    <label className="block text-xs font-semibold">Reason<textarea required maxLength={5000} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={field}/></label>
    <div><h3 className="text-xs font-semibold">New follow-up dates · 09:00 Bangladesh time</h3>
      {dates.map((date, index) => <div className="mt-2 flex items-center gap-2" key={index}><input required type="date" value={date} onChange={(e) => setDates(dates.map((v, i) => i === index ? e.target.value : v))} className="min-w-0 flex-1 rounded-md border border-slate-200 p-2 text-xs"/><button type="button" disabled={dates.length === 1} onClick={() => setDates(dates.filter((_, i) => i !== index))} className="text-xs text-slate-600">Remove</button></div>)}
      {dates.length < 5 && <button type="button" onClick={() => setDates([...dates, ""])} className="mt-2 text-xs font-semibold text-primary">Add date</button>}
    </div>
    {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
    <button disabled={busy} className="h-10 w-full rounded-md bg-primary text-xs font-bold text-white">{busy ? "Saving…" : mode === "now" ? "Reopen now" : "Save schedule"}</button>
    <button type="button" onClick={() => setMode("")} className="text-xs text-slate-600">Cancel</button>
  </form>;
  return <div className="space-y-3 border-b border-slate-200 pb-5">
    <p className="text-xs text-slate-500">{scheduled ? "Reopening scheduled for " + new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }).format(new Date(scheduled)) : "This opportunity is closed as lost."}</p>
    <button type="button" onClick={() => setMode("now")} className="h-10 w-full rounded-md bg-primary text-xs font-bold text-white">Reopen now</button>
    <button type="button" onClick={() => setMode("schedule")} className="h-10 w-full rounded-md border border-slate-200 text-xs font-semibold">{scheduled ? "Edit reopening schedule" : "Schedule reopening"}</button>
    {scheduled && <button type="button" disabled={busy} onClick={() => void send("cancel")} className="text-xs text-rose-700">Cancel scheduled reopening</button>}
    {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
  </div>;
}
