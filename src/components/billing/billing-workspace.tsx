"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { InvoiceActions } from "./invoice-actions";
import { BillingTermsFields, emptyTerms } from "./billing-terms-fields";
import { billingTermsSchema, scheduleLabels, type BillingTerms } from "@/features/billing/types";

type Invoice = { id: string; number: number; projectId: string; projectName: string; clientName: string; clientEmail: string | null; description: string; amount: string; currency: string; dueAt: string; received: string; balance: string; status: string; payments: { id: string; amount: string; receivedAt: string; reference: string | null }[] };
type Project = { id: string; name: string; budgetType: string; budgetAmount: string | null; currency: string | null; billingTerms: unknown };
type Data = { admin: boolean; project: Project | null; invoices: Invoice[]; error?: string };
const field = "mt-1 w-full rounded-md border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-primary";
const button = "rounded-md bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50";
const today = () => new Date().toISOString().slice(0, 10);
export function BillingWorkspace({ projectId }: { projectId?: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [terms, setTerms] = useState<BillingTerms>(emptyTerms);
  const [editing, setEditing] = useState<"terms" | null>(null);
  const [paymentId, setPaymentId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const load = useCallback(async () => {
    const res = await dashboardFetch("/api/billing" + (projectId ? "?projectId=" + encodeURIComponent(projectId) : ""), { cache: "no-store" });
    const result = await res.json() as Data;
    if (!res.ok) throw new Error(result.error || "Could not load billing.");
    setData(result);
    const parsed = billingTermsSchema.safeParse(result.project?.billingTerms);
    setTerms(parsed.success ? parsed.data : emptyTerms);
  }, [projectId]);
  useEffect(() => {
    void (async () => { try { await load(); } catch (e) { setError(e instanceof Error ? e.message : "Could not load billing."); } })();
  }, [load]);
  async function save(body: Record<string, unknown>) {
    if (busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const res = await dashboardFetch("/api/billing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await res.json() as { error?: string };
      if (!res.ok) throw new Error(result.error || "Could not save.");
      setEditing(null); setPaymentId(""); setAmount(""); setDescription(""); setReference("");
      setMessage("Billing record saved."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    finally { setBusy(false); }
  }
  if (!data) return error ? <p role="alert" className="text-sm text-rose-700">{error}</p> : <div className="h-24 animate-pulse rounded-md bg-slate-100"/>;
  return <section className="space-y-4">
    {projectId && <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-bold text-slate-900">Billing & invoices</h2>
      {data.admin && <div className="flex gap-2"><button className={button} onClick={() => { setEditing("terms"); setPaymentId(""); }}>Billing terms</button><Link href={`/invoices/new?projectId=${encodeURIComponent(projectId)}`} className={button}>Generate invoice</Link></div>}
    </div>}
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
    {editing === "terms" && <form className="space-y-3 rounded-md border border-slate-200 p-4" onSubmit={e => { e.preventDefault(); void save({ action: "terms", projectId, terms }); }}>
      <BillingTermsFields value={terms} onChange={setTerms}/><button disabled={busy} className={button}>Save terms</button> <button type="button" onClick={() => setEditing(null)} className="text-xs text-slate-500">Cancel</button>
    </form>}
    {projectId && data.admin && (() => {
      const parsed = billingTermsSchema.safeParse(data.project?.billingTerms);
      if (!parsed.success) return <p className="text-xs text-slate-500">Payment terms not set.</p>;
      const t = parsed.data;
      return <div className="space-y-1 text-xs text-slate-600">
        <p>Schedule · {scheduleLabels[t.schedule]}</p>
        {t.depositPercent && t.schedule === "DEPOSIT" && <p>Deposit · {t.depositPercent}%</p>}
        {t.reportedReceived && <p>Reported received · {data.project?.currency} {t.reportedReceived} (verify before recording)</p>}
        {t.notes && <p className="whitespace-pre-wrap">{t.notes}</p>}
      </div>;
    })()}
    {data.invoices.length === 0 && <p className="rounded-md bg-slate-50 p-4 text-sm text-slate-500">No invoices yet.</p>}
    {data.invoices.map(i => <article key={i.id} className="space-y-2 rounded-md border border-slate-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold">INV-{String(i.number).padStart(4, "0")} · {i.projectName}</h3><span className="rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-primary">{i.status}</span></div>
      <p className="text-xs text-slate-500">{i.clientName} · Due {i.dueAt}</p>
      <p className="text-sm">{i.description}</p>
      <Link href={`/invoices/${i.id}`} className="inline-block text-xs font-semibold text-primary hover:underline">Preview invoice</Link>
      <p className="text-xs font-semibold">Total {i.currency} {i.amount} · Received {i.received} · Balance {i.balance}</p>
      {i.payments.map(p => <p key={p.id} className="text-xs text-slate-500">Payment {p.amount} · {p.receivedAt}{p.reference ? " · " + p.reference : ""}</p>)}
      {data.admin && <InvoiceActions id={i.id} email={i.clientEmail} onDeleted={() => { setMessage("Invoice deleted."); void load().catch(e => setError(e.message)); }}/>}
      {data.admin && Number(i.balance) > 0 && (paymentId === i.id ? <form className="space-y-2" onSubmit={e => { e.preventDefault(); void save({ action: "payment", invoiceId: i.id, amount, receivedAt: date, reference }); }}>
        <label className="block text-xs">Amount received<input required type="number" min=".01" max={i.balance} step=".01" className={field} value={amount} onChange={e => setAmount(e.target.value)}/></label>
        <label className="block text-xs">Received date<input required type="date" className={field} value={date} onChange={e => setDate(e.target.value)}/></label>
        <label className="block text-xs">Reference<input maxLength={500} className={field} value={reference} onChange={e => setReference(e.target.value)}/></label>
        <button disabled={busy} className={button}>Save payment</button> <button type="button" onClick={() => setPaymentId("")} className="text-xs">Cancel</button>
      </form> : <button className={button} onClick={() => { setPaymentId(i.id); setAmount(i.balance); setDate(today()); setReference(""); setEditing(null); }}>Record payment</button>)}
    </article>)}
    {!projectId && data.admin && <p className="text-xs text-slate-500">Create an invoice using New invoice or the Generate invoice button on a project.</p>}
  </section>;
}
