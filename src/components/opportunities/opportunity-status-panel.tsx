"use client";

import { useState, type FormEvent } from "react";

export function OpportunityStatusPanel({ status, initial, onSave, onRequest }: {
  status: string; initial: string;
  onSave: (status: string, note: string) => Promise<void>;
  onRequest: (note: string) => void;
}) {
  const [next, setNext] = useState(initial);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!note.trim() || busy || next === status) return;
    if (next === "Closed Won") { onRequest(note.trim()); return; }
    setBusy(true); setError("");
    try { await onSave(next, note.trim()); setNote(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update status."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-4">
    <div><h2 className="font-heading text-lg font-bold text-slate-900">Update opportunity status</h2><p className="mt-1 text-xs text-slate-500">Record the reason for this change.</p></div>
    <label className="block text-xs font-semibold text-slate-700">Status
      <select value={next} disabled={busy} onChange={(event) => setNext(event.target.value)} className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm">
        {["Discovery", "Proposal Sent", "Negotiation", "Closed Won", "Closed Lost"].map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
    <label className="block text-xs font-semibold text-slate-700">Status note
      <textarea required maxLength={5000} rows={5} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What changed and why?" className="mt-2 w-full rounded-md border border-slate-200 p-3 text-sm outline-none focus:border-primary"/>
    </label>
    {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
    <button type="submit" disabled={busy || next === status || !note.trim()} className="h-10 w-full rounded-md bg-primary text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : next === "Closed Won" ? "Request Project" : "Submit status update"}</button>
  </form>;
}
