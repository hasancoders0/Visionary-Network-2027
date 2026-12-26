"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function ResetAccountForm({ token }: { token: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) { setMessage("Passwords do not match."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/recovery/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, username, password }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not reset account.");
      setDone(true); setPassword(""); setConfirm("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not reset account."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto w-full max-w-md px-5 py-16">
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="font-heading text-xl font-bold">Reset account</h1>
      {done ? <p className="mt-4 text-sm text-emerald-700">Your account has been updated.</p> : !token ? <p className="mt-4 text-sm text-rose-700">This recovery link is invalid.</p> :
        <form onSubmit={submit} className="mt-5 space-y-4">
          {([["Username", username, setUsername, "text"], ["New password", password, setPassword, "password"], ["Confirm password", confirm, setConfirm, "password"]] as const).map(([label, value, setter, type]) =>
            <label key={label} className="block text-sm font-semibold">{label}<input required type={type} value={value} onChange={e => setter(e.target.value)} autoComplete={type === "password" ? "new-password" : "username"} minLength={type === "password" ? 8 : 3} className="mt-2 h-11 w-full rounded-md border border-slate-200 px-3"/></label>)}
          {message && <p role="alert" className="text-sm text-rose-700">{message}</p>}
          <button disabled={busy} className="h-11 w-full rounded-md bg-primary text-sm font-bold text-white">{busy ? "Saving…" : "Reset account"}</button>
        </form>}
      <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-primary">Back to sign in</Link>
    </section>
  </div>;
}
