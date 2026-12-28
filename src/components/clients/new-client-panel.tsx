"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, UserPlus } from "lucide-react";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

const fields = [
  ["fullName", "Full name", "Client’s full name"],
  ["email", "Contact email", "name@example.com"],
  ["companyName", "Company", "Company name"],
  ["phone", "Phone", "Phone number"],
  ["whatsappNumber", "WhatsApp", "WhatsApp number"],
  ["location", "Location", "City, country"],
  ["source", "Source", "How you found this client"],
] as const;

export function NewClientPanel({ onCancel, onSaved }: { onCancel: () => void; onSaved: (id: string) => void }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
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
      onSaved(result.client.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the client.");
    } finally { setSaving(false); }
  }

  return <form onSubmit={submit} className="space-y-4">
    <div><h2 className="font-heading text-lg font-bold text-slate-900">New client</h2>
      <p className="mt-1 text-xs leading-5 text-slate-500">Save the client’s details now. You can invite them to register later.</p></div>
    {fields.map(([key, label, placeholder], index) => <label key={key} className="block text-xs font-semibold text-slate-700">{label}{key === "fullName" ? " *" : " (optional)"}
      <input required={key === "fullName"} autoFocus={index === 0} type={key === "email" ? "email" : key === "phone" || key === "whatsappNumber" ? "tel" : "text"}
        maxLength={key === "fullName" ? 160 : key === "email" ? 254 : 255} value={values[key] ?? ""} disabled={saving}
        onChange={event => setValues(current => ({ ...current, [key]: event.target.value }))} placeholder={placeholder}
        className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/>
    </label>)}
    {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
    <button type="submit" disabled={saving || !values.fullName?.trim()} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">
      {saving ? <LoaderCircle size={15} className="animate-spin"/> : <UserPlus size={15}/ >}{saving ? "Saving…" : "Save client"}
    </button>
    <button type="button" onClick={onCancel} disabled={saving} className="text-xs font-semibold text-slate-600 hover:text-primary">Cancel</button>
  </form>;
}
