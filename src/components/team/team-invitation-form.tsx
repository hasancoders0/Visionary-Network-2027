"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, UserPlus } from "lucide-react";
import { loadTeamMembers, saveTeamMembers, type EmploymentType, type TeamMemberRecord, type TeamRole } from "@/features/team/team-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";

export function TeamInvitationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [personalEmail, setPersonalEmail] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("Employee");
  const [employmentType, setEmploymentType] = useState<EmploymentType>("Full-time");
  const [title, setTitle] = useState("");
  const [canManageSite, setCanManageSite] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const normalizedBusinessEmail = businessEmail.trim().toLowerCase();
    const normalizedPersonalEmail = personalEmail.trim().toLowerCase();
    setSending(true);
    try {
      const roleCode = role === "Admin" ? "ADMIN" : role === "Salesperson" ? "SALESPERSON" : "EMPLOYEE";
      const response = await fetch("/api/invitations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "team", name: name.trim(), email: normalizedPersonalEmail, businessEmail: normalizedBusinessEmail, role: roleCode, employmentType, title: title.trim(), canManageSite: role === "Admin" || (role === "Employee" && canManageSite) }) });
      const result = await response.json() as { error?: string; invitationId?: string; acceptUrl?: string };
      if (!response.ok || !result.invitationId || !result.acceptUrl) throw new Error(result.error || "Could not send this invitation.");
      const invitation: TeamMemberRecord = {
        id: result.invitationId,
        name: name.trim(),
        personalEmail: normalizedPersonalEmail,
        email: normalizedBusinessEmail,
        role,
        employmentType,
        title: title.trim(),
        canManageSite: role === "Admin" || (role === "Employee" && canManageSite),
        publicProfile: false,
        profileComplete: false,
        status: "Invitation pending",
      };
      saveTeamMembers([...loadTeamMembers().filter((member) => member.id !== invitation.id), invitation]);
      router.push(`/team-management?invite=${encodeURIComponent(result.acceptUrl)}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send this invitation.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div><Link href="/team-management" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14} />Back to team management</Link><p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">People and access</p><h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Invite a team member</h2><p className="mt-2 text-sm leading-6 text-slate-500">Invite an administrator, employee, or salesperson. They will create their own username and password after accepting.</p></div>

      <form onSubmit={submitInvite} className="space-y-5">
        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-blue-50 text-primary"><UserPlus size={16} /></span><h3 className="font-heading text-base font-bold text-slate-900">Member details</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">The invitation will be addressed to their personal email. Business email, role, title, and employment type will be managed by the workspace.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Full name <span className="text-rose-500">*</span><input required autoFocus value={name} onChange={(event) => setName(event.target.value)} className={inputClass} placeholder="Member’s full name" /></label>
            <label className={labelClass}>Personal email <span className="text-rose-500">*</span><span className="relative block"><Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input required type="email" value={personalEmail} onChange={(event) => setPersonalEmail(event.target.value)} className={`${inputClass} pl-9`} placeholder="name@example.com" /></span></label>
            <label className={labelClass}>Business email <span className="text-rose-500">*</span><span className="relative block"><Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input required type="email" value={businessEmail} onChange={(event) => setBusinessEmail(event.target.value)} className={`${inputClass} pl-9`} placeholder="name@company.com" /></span></label>
            <label className={labelClass}>Role <span className="text-rose-500">*</span><select required value={role} onChange={(event) => { const nextRole = event.target.value as TeamRole; setRole(nextRole); if (nextRole !== "Employee") setCanManageSite(false); }} className={inputClass}><option value="Admin">Admin</option><option value="Employee">Employee</option><option value="Salesperson">Salesperson</option></select></label>
            <label className={labelClass}>Title <span className="text-rose-500">*</span><input required value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} placeholder={role === "Salesperson" ? "e.g. Sales Executive" : role === "Admin" ? "e.g. Founder, CEO, or Manager" : "e.g. Frontend Developer"} /></label>
            <label className={labelClass}>Employment type <span className="text-rose-500">*</span><select required value={employmentType} onChange={(event) => setEmploymentType(event.target.value as EmploymentType)} className={inputClass}><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option></select></label>
          </div>
          <div className="mt-5 flex items-start gap-2 rounded-md bg-slate-50 px-3.5 py-3 text-[11px] leading-5 text-slate-600"><span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-primary" />The member will add their own profile image and personal introduction from My Profile after registering.</div>
        </section>

        {role === "Employee" && <section className="rounded-md border border-blue-100 bg-blue-50/50 p-5 sm:p-6"><label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={canManageSite} onChange={(event) => setCanManageSite(event.target.checked)} className="mt-0.5 size-4 accent-blue-600" /><span><span className="block text-sm font-bold text-slate-800">Can manage the public website</span><span className="mt-1 block text-xs leading-5 text-slate-600">Allows access to website content pages and Site Settings. It does not grant agency, client, or finance administration.</span></span></label></section>}
        {role === "Admin" && <p className="rounded-md border border-blue-100 bg-blue-50/50 px-4 py-3 text-xs leading-5 text-slate-600">Administrators have full access to workspace administration and website management.</p>}

        {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Link href="/team-management" className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link><button type="submit" disabled={sending} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-60">{sending ? "Sending invitation…" : <><Mail size={14} />Send invitation</>}</button></div>
        <p className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-[11px] leading-5 text-slate-600">Invitation emails are sent from the workspace mailbox to the member’s personal email. The member signs in with their business email after accepting.</p>
      </form>
    </div>
  );
}
