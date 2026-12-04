"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { DEMO_SESSION_KEY, demoAccounts, type DemoAccount } from "@/features/authentication/demo-accounts";

export function DemoLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<DemoAccount["role"]>("admin");
  const [error, setError] = useState("");

  function chooseAccount(account: DemoAccount) {
    setSelectedRole(account.role);
    setEmail(account.email);
    setPassword(account.password);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identity: email, password }) });
      const result = await response.json() as { user?: { role: string; email: string | null; username: string | null; name: string | null; title: string | null; canManageSite: boolean }; error?: string };
      if (!response.ok || !result.user) { setError(result.error ?? "The account or password is incorrect."); return; }
      const role = result.user.role.toLowerCase() as DemoAccount["role"];
      const account = demoAccounts.find((item) => item.role === role);
      sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ role, label: account?.label ?? role, name: result.user.name ?? "", jobTitle: result.user.title ?? "", email: result.user.email ?? "", username: result.user.username, canManageSite: result.user.canManageSite }));
      router.push("/dashboard");
    } catch {
      setError("Sign-in is unavailable. Check the database connection, then try again.");
    }
  }

  const activeAccount = demoAccounts.find((account) => account.role === selectedRole) ?? demoAccounts[0];

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.02fr_.98fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 px-10 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="pointer-events-none absolute -right-44 top-12 size-[34rem] rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-emerald-400/10 blur-3xl" />
        <Link href="/" aria-label="Visionary Network home" className="relative z-10 inline-flex w-fit">
          <Image src="/assets/logo-light.svg" alt="Visionary Network" width={850} height={270} className="h-11 w-auto" priority />
        </Link>
        <div className="relative z-10 max-w-xl pb-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-blue-100"><Sparkles size={14} className="text-emerald-300" /> Connected work, made clearer</span>
          <h1 className="mt-6 font-heading text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">Your work, moving forward.</h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-slate-300">Track project progress, tasks, and team updates from one connected workspace. Sign in with a demo account to explore.</p>
          <div className="mt-8 flex items-center gap-3 text-sm text-slate-300"><ShieldCheck size={18} className="text-emerald-300" /> Four demo accounts, each with a different role</div>
        </div>
        <p className="relative z-10 text-xs text-slate-500">© {new Date().getFullYear()} Visionary Network</p>
      </section>

      <section className="flex items-center justify-center px-5 py-8 sm:px-8 lg:px-10">
        <div className="w-full max-w-[460px]">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/" aria-label="Visionary Network home"><Image src="/assets/logo.svg" alt="Visionary Network" width={850} height={270} className="h-10 w-auto" priority /></Link>
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500"><ArrowLeft size={15} /> Back to website</Link>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-[0_24px_80px_-34px_rgba(15,23,42,.24)] sm:p-9">
            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50 text-primary"><LockKeyhole size={21} /></div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[.18em] text-primary">Client workspace</p>
            <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Sign in with one of the demo accounts below.</p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <label className="block text-sm font-semibold text-slate-700">Email or username
                <input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" />
              </label>
              <label className="block text-sm font-semibold text-slate-700">Password
                <span className="relative mt-2 block">
                  <input required type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 pr-12 text-sm font-normal text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" />
                  <button type="button" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center text-slate-400 hover:text-slate-700">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </span>
              </label>
              {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm leading-5 text-rose-700">{error}</p>}
              <button type="submit" className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20">Sign in <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></button>
            </form>

            <div className="my-6 flex items-center gap-3"><span className="h-px flex-1 bg-slate-100" /><span className="text-[11px] font-semibold uppercase tracking-[.12em] text-slate-400">Demo access</span><span className="h-px flex-1 bg-slate-100" /></div>
            <div className="space-y-2">
              {demoAccounts.map((account) => {
                const active = account.role === selectedRole;
                return (
                  <button key={account.role} type="button" aria-pressed={active} onClick={() => chooseAccount(account)} className={`w-full rounded-xl border p-3.5 text-left transition ${active ? "border-blue-200 bg-blue-50/60 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"}`}>
                    <span className="flex items-start justify-between gap-3">
                      <span><span className="block text-sm font-bold text-slate-800">{account.label}</span><span className="mt-0.5 block text-xs leading-5 text-slate-500">{account.description}</span></span>
                      <span className={`mt-1 size-4 shrink-0 rounded-full border-2 ${active ? "border-primary bg-primary ring-2 ring-blue-100" : "border-slate-300"}`} />
                    </span>
                    <span className="mt-2.5 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 rounded-xl bg-white/80 px-3 py-2 font-mono text-[11px] text-slate-600">
                      <span className="truncate">{account.email}</span><span className="font-sans text-slate-400">Email</span>
                      <span>{account.password}</span><span className="font-sans text-slate-400">Password</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800">Demo accounts are stored in the connected database. Use these credentials only in the private testing environment.</p>
          </div>
          <p className="mt-5 text-center text-xs text-slate-400">Having trouble signing in? <Link href="/project-request" className="font-semibold text-primary hover:underline">Contact our team</Link></p>
          <span className="sr-only">Selected account: {activeAccount.label}</span>
        </div>
      </section>
    </div>
  );
}
