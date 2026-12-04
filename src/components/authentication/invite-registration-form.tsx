"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { DEMO_SESSION_KEY } from "@/features/authentication/demo-accounts";
import { loadTeamMembers, saveTeamMembers, type TeamMemberRecord } from "@/features/team/team-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";

export function InviteRegistrationForm({ inviteId }: { inviteId?: string }) {
  const router = useRouter();
  const [member, setMember] = useState<TeamMemberRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const invitedMember = loadTeamMembers().find((item) => item.id === inviteId && item.status === "Invitation pending") ?? null;
    setMember(invitedMember);
    setLoading(false);
  }, [inviteId]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!member) return;
    const normalizedUsername = username.trim();
    if (normalizedUsername.length < 3) {
      setError("Choose a username with at least 3 characters.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    const members = loadTeamMembers();
    if (members.some((item) => item.id !== member.id && item.username?.toLowerCase() === normalizedUsername.toLowerCase())) {
      setError("That username is already in use. Choose another one.");
      return;
    }
    const updatedMember = { ...member, username: normalizedUsername, status: "Active" as const, profileComplete: false, publicProfile: false };
    saveTeamMembers(members.map((item) => item.id === member.id ? updatedMember : item));
    const role = member.role === "Admin" ? "admin" : member.role === "Salesperson" ? "salesperson" : "employee";
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ role, label: member.role, name: member.name, jobTitle: member.title, employmentType: member.employmentType ?? "Full-time", email: member.email, personalEmail: member.personalEmail, canManageSite: member.canManageSite }));
    router.push("/profile");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-xl rounded-md border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <Link href="/" aria-label="Visionary Network home" className="inline-flex"><Image src="/assets/logo.svg" alt="Visionary Network" width={850} height={270} className="h-10 w-auto" /></Link>
        {loading ? <p className="mt-10 text-sm text-slate-500">Checking your invitation…</p> : member ? <>
          <div className="mt-8 flex size-11 items-center justify-center rounded-md bg-blue-50 text-primary"><LockKeyhole size={20} /></div>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Complete your account</p>
          <h1 className="mt-2 font-heading text-2xl font-extrabold text-slate-950">Welcome, {member.name}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Create a username and password. Your business email, role, title, and employment type are set by your workspace administrator. You can update your personal email from My Profile later.</p>
          <div className="mt-6 grid gap-3 rounded-md border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Personal email · invitation address</p><p className="mt-1 break-all text-xs font-semibold text-slate-800">{member.personalEmail || "—"}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Business email · administrator managed</p><p className="mt-1 break-all text-xs font-semibold text-slate-800">{member.email}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Role · administrator managed</p><p className="mt-1 text-xs font-semibold text-slate-800">{member.role}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Title · administrator managed</p><p className="mt-1 text-xs font-semibold text-slate-800">{member.title}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Employment type · administrator managed</p><p className="mt-1 text-xs font-semibold text-slate-800">{member.employmentType ?? "Full-time"}</p></div></div>
          <form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-xs font-semibold text-slate-700">Username<input required minLength={3} autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className={inputClass} placeholder="Choose a username" /></label><label className="block text-xs font-semibold text-slate-700">Password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} placeholder="At least 8 characters" /></label><label className="block text-xs font-semibold text-slate-700">Confirm password<input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} placeholder="Enter the password again" /></label>{error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700">{error}</p>}<button type="submit" className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover">Create account and continue<ArrowRight size={15} /></button></form>
          <p className="mt-4 flex items-start gap-2 rounded-md bg-amber-50 p-3 text-[11px] leading-5 text-amber-900"><ShieldCheck size={14} className="mt-0.5 shrink-0" />This is a browser-only preview. Passwords are not saved; secure account creation and invitation verification will use the configured authentication and email services.</p>
        </> : <div className="mt-9"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-700">Invitation unavailable</p><h1 className="mt-2 font-heading text-2xl font-extrabold text-slate-950">This invite cannot be used</h1><p className="mt-2 text-sm leading-6 text-slate-500">It may be invalid, expired, or already accepted. Ask your workspace administrator for a new invitation.</p><Link href="/login" className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white">Go to sign in<ArrowRight size={14} /></Link></div>}
      </section>
    </main>
  );
}
