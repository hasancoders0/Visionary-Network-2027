"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, LoaderCircle, Save, UserRound } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

const fields = [
  ["fullName", "Full name", "Client’s full name"],
  ["accountEmail", "Sign-in email", "Email to use when inviting"],
  ["username", "Username", "Optional suggested username"],
  ["email", "Contact email", "Optional contact email"],
  ["companyName", "Company", "Company name"],
  ["phone", "Phone", "Phone number"],
  ["whatsappNumber", "WhatsApp number", "WhatsApp number"],
  ["location", "Location", "City, country"],
  ["source", "Source", "How you found this client"],
] as const;

const fieldClass = "mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";

export function NewClientPage() {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>({ registrationStatus: "UNREGISTERED" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !values.fullName?.trim()) return;
    setSaving(true);
    setError("");
    try {
      const response = await dashboardFetch("/api/clients", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values),
      });
      const result = await response.json() as { client?: { id: string }; error?: string };
      if (!response.ok || !result.client) throw new Error(result.error ?? "Could not save the client.");
      router.push("/clients");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the client.");
      setSaving(false);
    }
  }

  const backLink = <Link href="/clients" className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><ArrowLeft size={14}/>Clients</Link>;
  const form = <form id="new-client-form" onSubmit={saveClient} className="space-y-7">
    <section className="space-y-4">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3"><UserRound size={16} className="text-primary"/><h2 className="text-sm font-bold text-slate-900">Client account</h2></div>
      <div className="grid gap-4 md:grid-cols-2">
        {fields.slice(0, 3).map(([key, label, placeholder]) => <label key={key} className="text-xs font-semibold text-slate-700">{label}{key === "fullName" ? " *" : ""}
          <input required={key === "fullName"} type={key === "email" || key === "accountEmail" ? "email" : key === "phone" || key === "whatsappNumber" ? "tel" : "text"}
            maxLength={key === "fullName" ? 160 : key === "email" || key === "accountEmail" ? 254 : key === "username" ? 32 : 255} value={values[key] ?? ""} disabled={saving}
            onChange={event => setValues(current => ({ ...current, [key]: event.target.value }))} placeholder={placeholder} className={fieldClass}/>
        </label>)}
      </div>
    </section>
    <section className="space-y-4">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3"><Building2 size={16} className="text-primary"/><h2 className="text-sm font-bold text-slate-900">Contact and business details</h2></div>
      <div className="grid gap-4 md:grid-cols-2">
        {fields.slice(3).map(([key, label, placeholder]) => <label key={key} className="text-xs font-semibold text-slate-700">{label}
          <input type={key === "email" ? "email" : key === "phone" || key === "whatsappNumber" ? "tel" : "text"} maxLength={key === "email" ? 254 : 255} value={values[key] ?? ""} disabled={saving}
            onChange={event => setValues(current => ({ ...current, [key]: event.target.value }))} placeholder={placeholder} className={fieldClass}/>
        </label>)}
      </div>
    </section>
    {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">{error}</p>}
    <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <Link href="/clients" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"><ArrowLeft size={14}/>Back to clients</Link>
      <button type="submit" disabled={saving || !values.fullName?.trim()} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-60">{saving ? <LoaderCircle size={15} className="animate-spin"/> : <Save size={15}/>}Save client</button>
    </div>
  </form>;

  return <WorkspacePageLayout className="project-detail-layout" icon={<UserRound size={18}/>} title="New client" description="Add a client to your directory." headerAction={backLink}
    leftPanel={<div className="p-5 sm:p-7">{form}</div>}
    rightPanel={<div className="space-y-4"><div className="flex items-center gap-2 text-primary"><Building2 size={16}/><h2 className="text-sm font-bold text-slate-900">Client status</h2></div>
      <p className="text-xs text-slate-500">Account status · Unregistered</p>
      <label className="block text-xs font-semibold text-slate-700">Client profile status
        <select form="new-client-form" value={values.registrationStatus} onChange={event => setValues(current => ({ ...current, registrationStatus: event.target.value }))} className={fieldClass}>
          <option value="UNREGISTERED">UNREGISTERED</option><option value="ARCHIVED">ARCHIVED</option>
        </select>
      </label>
      <p className="text-xs leading-5 text-slate-500">Save the client first. You can invite them to register from the client directory when portal access is needed.</p></div>}
    rightPanelLabel="Client status" rightPanelClassName="flex flex-col"/>;
}
