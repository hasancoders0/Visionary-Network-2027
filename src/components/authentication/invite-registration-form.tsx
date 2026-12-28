"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
type Invitation = { suggestedUsername?: string; email: string; name: string; role: "ADMIN" | "EMPLOYEE" | "SALESPERSON" | "CLIENT"; title: string | null; employmentType: string | null; businessEmail: string | null };

export function InviteRegistrationForm({ token }: { token?: string }) {
  const router = useRouter();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [submitting, setSubmitting] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState(token ? "" : "This invitation link is missing its secure token.");

  useEffect(() => {
    let cancelled = false;
    if (!token) return;
    void fetch(`/api/invitations/accept?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { invitation?: Invitation; error?: string };
        if (!response.ok || !result.invitation) throw new Error(result.error || "This invitation is unavailable.");
        if (!cancelled) { setInvitation(result.invitation); setUsername(result.invitation.suggestedUsername ?? ""); }
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not verify this invitation."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) { setError("The passwords do not match."); return; }
    setSubmitting(true);
    try {
      const response = await fetch("/api/invitations/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, username, password }) });
      const result = await response.json() as { error?: string; redirectTo?: string };
      if (!response.ok) throw new Error(result.error || "Could not accept this invitation.");
      router.replace(result.redirectTo || "/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not accept this invitation.");
    } finally {
      setSubmitting(false);
    }
  }

  const roleLabel = invitation?.role === "CLIENT" ? "Client" : invitation?.role === "ADMIN" ? "Admin" : invitation?.role === "SALESPERSON" ? "Salesperson" : "Employee";
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
    <section className="w-full max-w-xl rounded-md border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
      <Link href="/" aria-label="Visionary Network home" className="inline-flex"><Image src="/assets/logo.svg" alt="Visionary Network" width={850} height={270} className="h-10 w-auto" /></Link>
      {loading ? <p className="mt-10 text-sm text-slate-500">Checking your invitation…</p> : invitation ? <>
        <div className="mt-8 flex size-11 items-center justify-center rounded-md bg-blue-50 text-primary"><LockKeyhole size={20} /></div>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Complete your account</p>
        <h1 className="mt-2 font-heading text-2xl font-extrabold text-slate-950">Welcome, {invitation.name}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Create a username and password to join the Visionary Network workspace.</p>
        <div className="mt-6 grid gap-3 rounded-md border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Invitation email</p><p className="mt-1 break-all text-xs font-semibold text-slate-800">{invitation.email}</p></div>{invitation.businessEmail && <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Business email</p><p className="mt-1 break-all text-xs font-semibold text-slate-800">{invitation.businessEmail}</p></div>}<div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Role</p><p className="mt-1 text-xs font-semibold text-slate-800">{roleLabel}</p></div>{invitation.title && <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Title</p><p className="mt-1 text-xs font-semibold text-slate-800">{invitation.title}</p></div>}{invitation.employmentType && <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Employment type</p><p className="mt-1 text-xs font-semibold text-slate-800">{invitation.employmentType.replaceAll("_", " ").toLowerCase()}</p></div>}</div>
        <form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-xs font-semibold text-slate-700">Username<input required minLength={3} maxLength={32} pattern="[A-Za-z0-9._-]{3,32}" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className={inputClass} placeholder="Choose a username" /></label><label className="block text-xs font-semibold text-slate-700">Password<input required minLength={8} maxLength={256} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} placeholder="At least 8 characters" /></label><label className="block text-xs font-semibold text-slate-700">Confirm password<input required minLength={8} maxLength={256} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} placeholder="Enter the password again" /></label>{error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700">{error}</p>}<button type="submit" disabled={submitting} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60">{submitting ? "Creating account…" : "Create account and continue"}<ArrowRight size={15} /></button></form>
        <p className="mt-4 text-[11px] leading-5 text-slate-500">Your invitation link expires after seven days and can only be used once.</p>
      </> : <div className="mt-9"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-700">Invitation unavailable</p><h1 className="mt-2 font-heading text-2xl font-extrabold text-slate-950">This invite cannot be used</h1><p className="mt-2 text-sm leading-6 text-slate-500">{error || "It may be invalid, expired, or already accepted."} Ask your workspace administrator for a new invitation.</p><Link href="/login" className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white">Go to sign in<ArrowRight size={14} /></Link></div>}
    </section>
  </main>;
}
