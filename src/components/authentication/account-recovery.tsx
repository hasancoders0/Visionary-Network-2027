"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";

export function AccountRecovery() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function requestLink() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/recovery/request", { method: "POST" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not send the recovery email.");
      setMessage("Recovery link sent to your account email. It expires in 30 minutes.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not send the recovery email."); }
    finally { setBusy(false); }
  }
  return <section>
    <h2 className="font-heading text-base font-bold text-slate-900">Account recovery</h2>
    <button type="button" disabled={busy} onClick={() => void requestLink()} className="mt-4 inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 px-3.5 text-xs font-semibold text-primary hover:bg-blue-50 disabled:opacity-60">
      <KeyRound size={14}/>{busy ? "Sending…" : "Reset username and password"}
    </button>
    {message && <p role="status" className="mt-3 text-xs text-slate-600">{message}</p>}
  </section>;
}
