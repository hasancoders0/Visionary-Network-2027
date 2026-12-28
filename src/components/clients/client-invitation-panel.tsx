"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useState, type FormEvent } from "react";
import { Check, LoaderCircle, Mail } from "lucide-react";

export function ClientInvitationPanel({ clientId, name = "", email = "", onCancel, onSent }: {
  clientId?: string; name?: string; email?: string; onCancel: () => void; onSent: () => void;
}) {
  const [fullName, setFullName] = useState(name);
  const [address, setAddress] = useState(email);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !fullName.trim() || !address.trim()) return;
    setError("");
    setSending(true);
    const normalized = address.trim().toLowerCase();
    try {
      const response = await dashboardFetch("/api/invitations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "client", clientId, name: fullName.trim(), email: normalized }),
      });
      const result = await response.json() as { error?: string; sent?: boolean };
      if (!response.ok || !result.sent) throw new Error(result.error || "Could not send this invitation.");
      setSentTo(normalized);
      onSent();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send this invitation.");
    } finally {
      setSending(false);
    }
  }

  if (sentTo) return <div className="space-y-4">
    <span className="inline-flex size-9 items-center justify-center rounded-md bg-emerald-50 text-emerald-700"><Check size={18}/></span>
    <h2 className="font-heading text-lg font-bold text-slate-900">Invitation sent</h2>
    <p className="break-words text-sm text-slate-600">A registration invitation was sent to {sentTo}.</p>
    <button type="button" onClick={onCancel} className="h-10 w-full rounded-md border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">Back to client details</button>
  </div>;

  const input = "mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10";
  return <form onSubmit={submit} className="space-y-4">
    <div><h2 className="font-heading text-lg font-bold text-slate-900">Invite to register</h2>
      <p className="mt-1 text-xs leading-5 text-slate-500">Send a secure registration link to the client.</p></div>
    <label className="block text-xs font-semibold text-slate-700">Full name
      <input required autoFocus maxLength={160} autoComplete="name" value={fullName} onChange={event => setFullName(event.target.value)} disabled={sending} className={input} placeholder="Client’s full name"/>
    </label>
    <label className="block text-xs font-semibold text-slate-700">Email
      <input required type="email" autoComplete="email" value={address} onChange={event => setAddress(event.target.value)} disabled={sending} className={input} placeholder="name@example.com"/>
    </label>
    {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
    <button type="submit" disabled={sending || !fullName.trim() || !address.trim()} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">
      {sending ? <LoaderCircle size={15} className="animate-spin"/> : <Mail size={15}/ >}{sending ? "Sending invitation…" : "Send invitation"}
    </button>
    <button type="button" onClick={onCancel} disabled={sending} className="text-xs font-semibold text-slate-600 hover:text-primary">Cancel</button>
  </form>;
}
