"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Building2, LoaderCircle, Save, UserRound } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

type ClientAccount = {
  id: string;
  fullName: string;
  accountEmail: string;
  username: string;
  email: string;
  companyName: string;
  phone: string;
  whatsappNumber: string;
  location: string;
  source: string;
  userStatus: string;
  registrationStatus: string;
};

const initialClient: ClientAccount = {
  id: "", fullName: "", accountEmail: "", username: "", email: "", companyName: "", phone: "", whatsappNumber: "", location: "", source: "", userStatus: "ACTIVE", registrationStatus: "REGISTERED",
};

const fieldClass = "mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";

export function ClientAccountEditPage({ userId }: { userId: string }) {
  const [client, setClient] = useState<ClientAccount>(initialClient);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void dashboardFetch(`/api/clients/accounts/${encodeURIComponent(userId)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { client?: ClientAccount; error?: string };
        if (!response.ok || !result.client) throw new Error(result.error ?? "Could not load this client account.");
        if (!cancelled) setClient(result.client);
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load this client account."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId]);

  async function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const response = await dashboardFetch(`/api/clients/accounts/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(client),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not save this client account.");
      setSaved(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this client account.");
    } finally {
      setSaving(false);
    }
  }

  const update = (key: keyof ClientAccount, value: string) => setClient((current) => ({ ...current, [key]: value }));

  const form = loading
    ? <div className="flex min-h-64 items-center justify-center text-sm text-slate-500"><LoaderCircle size={16} className="mr-2 animate-spin"/>Loading client account…</div>
    : error && !client.id
      ? <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>
      : <form id="client-edit-form" onSubmit={saveClient} className="space-y-7">
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3"><UserRound size={16} className="text-primary"/><h2 className="text-sm font-bold text-slate-900">Client account</h2></div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className={labelClass}>Full name<input required value={client.fullName} onChange={(event) => update("fullName", event.target.value)} className={fieldClass} autoComplete="name"/></label>
              <label className={labelClass}>Sign-in email<input required={client.userStatus !== "UNREGISTERED"} type="email" value={client.accountEmail} onChange={(event) => update("accountEmail", event.target.value)} className={fieldClass} autoComplete="email"/></label>
              <label className={labelClass}>Username<input value={client.username} onChange={(event) => update("username", event.target.value)} className={fieldClass} autoComplete="username" placeholder="Optional username"/></label>

            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3"><Building2 size={16} className="text-primary"/><h2 className="text-sm font-bold text-slate-900">Contact and business details</h2></div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className={labelClass}>Contact email<input type="email" value={client.email} onChange={(event) => update("email", event.target.value)} className={fieldClass} placeholder="Optional contact email"/></label>
              <label className={labelClass}>Company<input value={client.companyName} onChange={(event) => update("companyName", event.target.value)} className={fieldClass}/></label>
              <label className={labelClass}>Phone<input type="tel" value={client.phone} onChange={(event) => update("phone", event.target.value)} className={fieldClass}/></label>
              <label className={labelClass}>WhatsApp number<input type="tel" value={client.whatsappNumber} onChange={(event) => update("whatsappNumber", event.target.value)} className={fieldClass}/></label>
              <label className={labelClass}>Location<input value={client.location} onChange={(event) => update("location", event.target.value)} className={fieldClass}/></label>
              <label className={labelClass}>Source<input value={client.source} onChange={(event) => update("source", event.target.value)} className={fieldClass}/></label>
            </div>
          </section>

          {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">{error}</p>}
          {saved && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">Client account updated.</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/clients" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><ArrowLeft size={14}/>Back to clients</Link>
            <button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60">{saving ? <LoaderCircle size={15} className="animate-spin"/> : <Save size={15}/>}Save client</button>
          </div>
        </form>;

  return <WorkspacePageLayout className="project-detail-layout" icon={<UserRound size={18}/>} title="Edit client" description="Update this Client account and its contact information." headerAction={<Link href="/clients" className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><ArrowLeft size={14}/>Clients</Link>} leftPanel={<div className="p-5 sm:p-7">{form}</div>} rightPanel={<div className="space-y-5">
    <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-blue-600">Role</p><p className="mt-1 text-sm font-semibold text-slate-900">Client</p></div>
    {!loading && client.id && <div className="space-y-4 border-t border-slate-100 pt-4">
      <h2 className="text-sm font-bold text-slate-900">Status</h2>
      {client.userStatus !== "UNREGISTERED" ? <label className={labelClass}>Account status<select form="client-edit-form" value={client.userStatus} onChange={event => update("userStatus", event.target.value)} className={fieldClass}>{["INVITED", "ACTIVE", "ON_LEAVE", "TERMINATED", "DISABLED"].map(status => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></label> : <p className="text-xs text-slate-500">Account status · Unregistered</p>}
      <label className={labelClass}>Client profile status<select form="client-edit-form" value={client.registrationStatus} onChange={event => update("registrationStatus", event.target.value)} className={fieldClass}>{(client.userStatus === "UNREGISTERED" ? ["UNREGISTERED", "ARCHIVED"] : ["UNREGISTERED", "INVITED", "REGISTERED", "ARCHIVED"]).map(status => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></label>
    </div>}
  </div>} rightPanelLabel="Client status" rightPanelClassName="flex flex-col"/>;
}
