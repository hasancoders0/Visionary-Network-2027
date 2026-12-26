"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ReceiptText, Save, Upload } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { InvoiceDocument } from "./invoice-document";
import type { InvoiceSnapshot } from "@/features/billing/invoice-snapshot";
import { invoiceTotal, type InvoiceItem } from "@/features/billing/invoice-items";
import { projectCurrencies } from "@/features/projects/project-options";
import { emptyInvoiceMeta, invoiceStatuses, paymentMethods, type InvoiceMeta, type InvoiceStatus } from "@/features/billing/invoice-meta";

type Project = { id: string; name: string; budgetType: string; budgetAmount: string | null; currency: string | null; billingTerms?: { billingType?: string; rate?: string; milestones?: { name: string; amount: string }[] } | null; client: { fullName: string; companyName: string | null; email: string | null } };
type ExistingInvoice = { id: string; number: number; amount: string; currency: string; status: string };
type InitialInvoice = { id: string; number: number; projectId: string | null; snapshot: InvoiceSnapshot; currency: string; amount: string; description: string; items: InvoiceItem[]; issued: string; due: string; received: string; meta: InvoiceMeta };
const statusLabels: Record<InvoiceStatus, string> = { DRAFT: "Draft", SENT: "Sent", PARTIAL: "Partially paid", PAID: "Paid", OVERDUE: "Overdue", VOID: "Void" };
const emptySnapshot: InvoiceSnapshot = { projectName: "", clientName: "", companyName: "", clientEmail: "" };
const field = "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const localDate = (offset = 0) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
};

export function InvoiceEditor({ initialProjectId, invoice, defaultCurrency = "USD" }: { initialProjectId?: string; invoice?: InitialInvoice; defaultCurrency?: string }) {
  const router = useRouter();
  const [projectId, setProjectId] = useState(invoice?.projectId ?? initialProjectId ?? "");
  const [projects, setProjects] = useState<{ id: string; name: string; client: { fullName: string } }[]>([]);
  const [meta, setMeta] = useState<InvoiceMeta>(invoice?.meta ?? emptyInvoiceMeta);
  const [snapshot, setSnapshot] = useState<InvoiceSnapshot>(invoice?.snapshot ?? emptySnapshot);
  const [contact, setContact] = useState(invoice?.snapshot.clientEmail || invoice?.meta.contactPhone || "");
  const [currency, setCurrency] = useState(invoice?.currency ?? (initialProjectId ? "" : defaultCurrency));
  const [items, setItems] = useState<InvoiceItem[]>(invoice?.items ?? [{ description: "", amount: "" }]);
  const amount = invoiceTotal(items);
  const [issued, setIssued] = useState(invoice?.issued ?? localDate());
  const [received, setReceived] = useState(invoice?.received ?? "0.00");
  const [correctionConfirmed, setCorrectionConfirmed] = useState(false);
  const [due, setDue] = useState(invoice?.due ?? localDate(14));
  const [existingBilling, setExistingBilling] = useState<{ invoices: ExistingInvoice[]; budget: string | null; currency: string | null; fixed: boolean } | null>(null);
  const [projectTerms, setProjectTerms] = useState<Project["billingTerms"]>(null);
  const [ready, setReady] = useState(Boolean(invoice) || !initialProjectId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const effectiveReceived = meta.status === "PAID" ? amount : received;
  const reducingPayment = Boolean(invoice && Number(effectiveReceived) < Number(invoice.received));

  useEffect(() => {
    if (invoice) return;
    const controller = new AbortController();
    void dashboardFetch("/api/invoice-projects", { signal: controller.signal, cache: "no-store" })
      .then(async r => { if (!r.ok) throw new Error("Could not load projects."); return await r.json() as { projects: typeof projects }; })
      .then(data => { if (!controller.signal.aborted) setProjects(data.projects); })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [invoice]);

  useEffect(() => {
    if (invoice || !projectId) return;
    const controller = new AbortController();
    void dashboardFetch("/api/billing?projectId=" + encodeURIComponent(projectId), { signal: controller.signal, cache: "no-store" })
      .then(async r => { const data = await r.json() as { project: Project | null; invoices: ExistingInvoice[]; error?: string }; if (!r.ok || !data.project) throw new Error(data.error || "Project unavailable."); return data; })
      .then(({ project: p, invoices }) => {
        if (controller.signal.aborted) return;
        if (!p) return;
        setSnapshot({ projectName: p.name, clientName: p.client.fullName, companyName: p.client.companyName ?? "", clientEmail: p.client.email ?? "" });
        setContact(p.client.email ?? "");
        setMeta(current => ({ ...current, contactPhone: "" }));
        const type = p.billingTerms?.billingType;
        setProjectTerms(p.billingTerms ?? null);
        setExistingBilling({ invoices: invoices.filter(i => i.status !== "Void"), budget: p.budgetAmount, currency: p.currency,
          fixed: type ? ["FULL", "PARTIAL", "MILESTONE"].includes(type) : p.budgetType === "FIXED_PRICE" });
        setCurrency(p.currency ?? "");
        setItems([{ description: p.name, amount: p.budgetType === "FIXED_PRICE" && (!type || type === "FULL") && !invoices.length ? p.budgetAmount ?? "" : "" }]); setReady(true);
        if (!p.currency) setError("Set the project currency before creating an invoice.");
      }).catch(e => { if (!controller.signal.aborted) { setError(e.message); setReady(false); } });
    return () => controller.abort();
  }, [projectId, invoice]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !ready) return;
    if (!issued || !due || issued > due) { setError("The due date must be on or after the issue date."); return; }
    if (meta.status === "OVERDUE" && due >= new Date().toISOString().slice(0, 10)) { setError("An overdue invoice must have a due date in the past."); return; }
    if (meta.status === "PARTIAL" && !(Number(received) > 0 && Number(received) < Number(amount))) {
      setError("Enter a received amount greater than zero and less than the invoice total."); return;
    }
    if (!snapshot.clientEmail.trim() && !meta.contactPhone.trim()) { setError("Enter a contact email or phone number."); return; }
    if (snapshot.clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(snapshot.clientEmail.trim())) { setError("Enter a valid contact email or phone number."); return; }
    if (meta.contactPhone && (meta.contactPhone.length > 80 || !/\d/.test(meta.contactPhone))) { setError("Enter a valid phone number."); return; }
    setBusy(true); setError("");
    try {
      const response = await dashboardFetch(invoice ? `/api/invoices/${invoice.id}` : "/api/billing", {
        method: invoice ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "invoice", projectId: projectId || null, currency, snapshot, items, dueAt: due, issuedAt: issued, received: effectiveReceived, billingMeta: meta, expectedReceived: invoice?.received, correctionConfirmed }),
      });
      const result = await response.json() as { id?: string; error?: string };
      if (!response.ok || !result.id) throw new Error(result.error || "Could not save invoice.");
      router.push("/invoices/" + result.id); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save invoice."); setBusy(false); }
  }
  function update(key: keyof InvoiceSnapshot, value: string) { setSnapshot(s => ({ ...s, [key]: value })); }
  function updateContact(value: string) {
    setContact(value);
    const phone = /^[+\d\s().-]*$/.test(value);
    setSnapshot(s => ({ ...s, clientEmail: phone ? "" : value }));
    setMeta(s => ({ ...s, contactPhone: phone ? value : "" }));
  }
  function updateItem(index: number, key: keyof InvoiceItem, value: string) {
    setItems(current => current.map((item, i) => i === index ? { ...item, [key]: value } : item));
  }
  function changeStatus(status: InvoiceStatus) {
    setCorrectionConfirmed(false);
    setMeta(current => ({ ...current, status, ...(!["PARTIAL", "PAID"].includes(status) ? { transactionReference: "", receipt: null } : {}) }));
    if (status === "PAID") setReceived(amount);
    else if (status !== "PARTIAL") setReceived("0.00");
    else if (Number(received) >= Number(amount)) setReceived("0.00");
  }
  function changeReceived(value: string) {
    setReceived(value);
    const n = Number(value);
    setMeta(current => ({ ...current, status: n >= Number(amount) && n > 0 ? "PAID" : n > 0 || current.status === "PARTIAL" ? "PARTIAL" : "DRAFT",
      ...(n <= 0 ? { receipt: null, transactionReference: "" } : {}) }));
  }
  function readReceipt(file?: File) {
    if (!file) return;
    if (!["application/pdf", "image/png", "image/jpeg"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError("Choose a PDF, PNG or JPEG up to 2 MB."); return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result).split(",")[1];
      if (!base64) return;
      setMeta(current => ({ ...current, receipt: { name: file.name.slice(0, 180), mime: file.type as "application/pdf" | "image/png" | "image/jpeg", base64 } }));
      setError("");
    };
    reader.onerror = () => setError("Could not read the receipt.");
    reader.readAsDataURL(file);
  }
  const editor = <form id="invoice-editor" onSubmit={submit} className="space-y-5">
      {error && !ready && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {!ready && !error && <div aria-label="Loading invoice" className="mx-auto aspect-[210/297] w-full max-w-[794px] animate-pulse rounded-sm border border-slate-200 bg-slate-100"/>}
      {!invoice && ready && projectTerms?.billingType === "MILESTONE" && !!projectTerms.milestones?.length && <label className="block space-y-1 text-xs font-semibold text-slate-700">Fill from milestone
        <select className={field} value="" onChange={e => {
          const milestone = projectTerms.milestones?.[Number(e.target.value)];
          if (milestone) setItems([{ description: milestone.name, amount: milestone.amount }]);
        }}><option value="">Choose a milestone to replace the first draft line</option>
          {projectTerms.milestones.map((m, index) => <option key={index} value={index}>{m.name} · {existingBilling?.currency} {m.amount}</option>)}
        </select>
      </label>}
      {!invoice && ready && projectTerms && ["HOURLY", "WEEKLY", "MONTHLY"].includes(projectTerms.billingType ?? "") && projectTerms.rate &&
        <p className="rounded-md bg-blue-50 p-3 text-sm text-blue-900">Project rate: {existingBilling?.currency} {projectTerms.rate} per {projectTerms.billingType === "HOURLY" ? "hour" : projectTerms.billingType === "WEEKLY" ? "week" : "month"}. Enter the amount for this billing period.</p>}
      {!invoice && ready && existingBilling && existingBilling.invoices.length > 0 && <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
        <p className="font-semibold">This project already has {existingBilling.invoices.length} active invoice{existingBilling.invoices.length === 1 ? "" : "s"}.</p>
        {existingBilling.fixed && existingBilling.budget && existingBilling.invoices.every(i => i.currency === existingBilling.currency) && <p>
          Billed: {existingBilling.currency} {(existingBilling.invoices.reduce((sum, i) => sum + Math.round(Number(i.amount) * 100), 0) / 100).toFixed(2)} · Remaining: {existingBilling.currency} {(Math.max(0, Math.round(Number(existingBilling.budget) * 100) - existingBilling.invoices.reduce((sum, i) => sum + Math.round(Number(i.amount) * 100), 0)) / 100).toFixed(2)}
        </p>}
        <p>Review existing invoices before billing again.</p>
        <div className="flex flex-wrap gap-3">{existingBilling.invoices.slice(0, 5).map(i => <Link key={i.id} href={`/invoices/${i.id}`} className="underline">INV-{String(i.number).padStart(4, "0")} · {i.status}</Link>)}</div>
      </div>}
      {ready && <InvoiceDocument data={{ ...snapshot, number: invoice?.number, issued, due, items, currency, amount, received: meta.status === "PAID" ? amount : received, note: meta.note, contactPhone: meta.contactPhone }}
        editing={{ lockProjectName: Boolean(projectId), onSnapshot: update, onDue: setDue, onIssued: setIssued, onReceived: changeReceived, onItem: updateItem,
          onAddItem: () => setItems(current => [...current, { description: "", amount: "" }]),
          onRemoveItem: index => setItems(current => current.length > 1 ? current.filter((_, i) => i !== index) : current) }}/>}
    </form>;
  return <div className="workspace-directory-layout">
    <WorkspacePageLayout icon={<ReceiptText size={18}/>} title={invoice ? "Edit invoice" : "New invoice"} description={invoice ? "INV-" + String(invoice.number).padStart(4, "0") : "Create and prepare an invoice."}
      leftPanel={editor} rightPanelLabel="Invoice changes" rightPanelBreakpoint="xl"
      rightPanel={<div className="space-y-5">
        <h2 className="font-heading text-base font-bold text-slate-900">Invoice details</h2>
        <div className="space-y-4 border-t border-slate-200 pt-4">
        <label className="block text-xs font-semibold text-slate-600">Payment status
          <select className={field + " mt-1"} value={meta.status} onChange={e => changeStatus(e.target.value as InvoiceStatus)}>
            {invoiceStatuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Company or client name
          <input form="invoice-editor" required maxLength={180} className={field + " mt-1"} value={snapshot.clientName} onChange={e => update("clientName", e.target.value)}/>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Contact email or phone
          <input form="invoice-editor" type="text" required maxLength={180} placeholder="Email or phone number" className={field + " mt-1"} value={contact} onChange={e => updateContact(e.target.value)}/>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Currency
          <select className={field + " mt-1"} value={currency} onChange={e => setCurrency(e.target.value)}>
            {projectCurrencies.map(c => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Project
          {invoice ? <input disabled className={field + " mt-1 bg-slate-50"} value={snapshot.projectName || "None"}/> :
            <select className={field + " mt-1"} value={projectId} onChange={e => {
              const id = e.target.value; setProjectId(id); setError(""); setExistingBilling(null); setProjectTerms(null);
              if (id) setReady(false);
              else { setReady(true); setSnapshot(emptySnapshot); setContact(""); setMeta(current => ({ ...current, contactPhone: "" })); setCurrency("USD"); setItems([{ description: "", amount: "" }]); }
            }}><option value="">None</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name} · {p.client.fullName}</option>)}</select>}
        </label>
        <label className="block text-xs font-semibold text-slate-600">Payment method
          <select className={field + " mt-1"} value={meta.paymentMethod ?? ""} onChange={e => setMeta({ ...meta, paymentMethod: (e.target.value || undefined) as InvoiceMeta["paymentMethod"] })}>
            <option value="">Select method</option>{paymentMethods.map(m => <option key={m}>{m}</option>)}
          </select>
        </label>
        {["PARTIAL", "PAID"].includes(meta.status) && <div className="space-y-3 border-t border-slate-200 pt-4">
          {meta.status === "PARTIAL" && <label className="block text-xs font-semibold text-slate-600">Received amount
            <input form="invoice-editor" required type="number" min=".01" max={Math.max(0, Number(amount) - .01)} step=".01" className={field + " mt-1"} value={received} onChange={e => changeReceived(e.target.value)}/>
          </label>}
          <label className="block text-xs font-semibold text-slate-600">Transaction reference
            <input maxLength={500} className={field + " mt-1"} value={meta.transactionReference} onChange={e => setMeta({ ...meta, transactionReference: e.target.value })}/>
          </label>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">Receipt or attachment</p>
            <input id="invoice-receipt" type="file" accept=".pdf,.png,.jpg,.jpeg" className="peer sr-only" onChange={e => { readReceipt(e.target.files?.[0]); e.target.value = ""; }}/>
            <label htmlFor="invoice-receipt" className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-primary hover:bg-blue-100 peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
              <Upload size={15}/>{meta.receipt ? "Replace receipt" : "Upload receipt"}
            </label>
            <p className="text-xs text-slate-500">PDF, PNG or JPEG · Max 2 MB</p>
          </div>
          {meta.receipt && <div className="flex items-center justify-between gap-2 text-xs"><a className="min-w-0 truncate text-primary underline" download={meta.receipt.name} href={`data:${meta.receipt.mime};base64,${meta.receipt.base64}`}>{meta.receipt.name}</a>
            <button type="button" onClick={() => setMeta({ ...meta, receipt: null })} className="text-rose-600">Remove</button></div>}
        </div>}
        <label className="block text-xs font-semibold text-slate-600">Note
          <textarea rows={4} maxLength={5000} className={field + " mt-1"} value={meta.note} onChange={e => setMeta({ ...meta, note: e.target.value })}/>
        </label>
        {reducingPayment && <label className="flex items-start gap-2 rounded-md bg-amber-50 p-3 text-xs text-amber-900">
          <input form="invoice-editor" required type="checkbox" checked={correctionConfirmed} onChange={e => setCorrectionConfirmed(e.target.checked)} className="mt-0.5"/>
          <span>Confirm received payment correction from {invoice?.received} to {effectiveReceived || "0"} {currency}. The adjustment will be recorded in payment history.</span>
        </label>}
        </div>
        <div className="space-y-2 border-t border-slate-200 pt-4">
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <button form="invoice-editor" disabled={busy || !ready || !currency} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50"><Save size={15}/>{busy ? "Saving…" : invoice ? "Save changes" : "Save invoice"}</button>
          <Link href={invoice ? "/invoices/" + invoice.id : "/invoices"} className="inline-flex h-10 w-full items-center justify-center rounded-md border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link>
        </div>
      </div>}/>
  </div>;
}

