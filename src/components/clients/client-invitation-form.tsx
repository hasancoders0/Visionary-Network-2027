"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Mail, UserPlus } from "lucide-react";
import { demoAccounts } from "@/features/authentication/demo-accounts";
import { loadClientInvitations, saveClientInvitations, type ClientInvitationRecord } from "@/features/clients/client-preview-store";
import { loadTeamMembers } from "@/features/team/team-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";

export function ClientInvitationForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [invitation, setInvitation] = useState<ClientInvitationRecord | null>(null);

  function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const normalizedEmail = email.trim().toLowerCase();
    const invitations = loadClientInvitations();
    const emailExists = demoAccounts.some((account) => account.email.toLowerCase() === normalizedEmail)
      || loadTeamMembers().some((member) => !member.removedAt && [member.email, member.personalEmail].some((value) => value?.toLowerCase() === normalizedEmail));
    if (emailExists || invitations.some((item) => item.status !== "Cancelled" && item.email.toLowerCase() === normalizedEmail)) {
      setError("An account or invitation already exists for this email address.");
      return;
    }

    const created: ClientInvitationRecord = {
      id: `client-invite-${crypto.randomUUID()}`,
      fullName: fullName.trim(),
      email: normalizedEmail,
      status: "Invitation pending",
      createdAt: new Date().toISOString(),
    };
    saveClientInvitations([...invitations, created]);
    setInvitation(created);
  }

  if (invitation) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="rounded-md border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
          <span className="flex size-11 items-center justify-center rounded-md bg-emerald-50 text-emerald-700"><Check size={20} /></span>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700">Client invitation prepared</p>
          <h2 className="mt-2 font-heading text-2xl font-extrabold text-slate-950">Invitation for {invitation.fullName}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{invitation.email} has been added as a pending client invitation in this browser preview.</p>
          <p className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">Email delivery and database storage are not connected yet, so no email was sent. The invitation is saved only in this browser until those services are configured.</p>
          <div className="mt-6 flex flex-wrap gap-2"><Link href="/clients" className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">Back to clients</Link><button type="button" onClick={() => { setInvitation(null); setFullName(""); setEmail(""); }} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover"><UserPlus size={14} />Invite another client</button></div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/clients" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14} />Back to clients</Link>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Client access</p>
        <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Invite a client</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">Invite a client to create an account and follow their projects, tasks, and updates.</p>
      </div>

      <form onSubmit={submitInvite} className="space-y-5">
        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-blue-50 text-primary"><UserPlus size={16} /></span><h3 className="font-heading text-base font-bold text-slate-900">Client details</h3></div>
          <p className="mt-2 text-xs leading-5 text-slate-500">The invitation will be sent to the client’s email address. They can set up their own sign-in details after accepting.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Full name <span className="text-rose-500">*</span><input required autoFocus autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputClass} placeholder="Client’s full name" /></label>
            <label className={labelClass}>Email <span className="text-rose-500">*</span><span className="relative block"><Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={`${inputClass} pl-9`} placeholder="name@example.com" /></span></label>
          </div>
        </section>
        {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => router.push("/clients")} className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover"><Mail size={14} />Create invitation</button></div>
        <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Email delivery and database storage are not connected yet. This preview records the invitation in this browser only; it will not send an email until those services are configured.</p>
      </form>
    </div>
  );
}

