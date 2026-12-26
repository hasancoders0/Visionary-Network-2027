import { useSystemPreferences } from "@/components/settings/system-preferences";
"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Eye, Plus, ReceiptText } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { InvoiceActions, InvoiceSharePanel } from "./invoice-actions";

export type DirectoryInvoice = {
  id: string; number: number; projectId: string | null; projectName: string; clientName: string;
  clientEmail: string | null; description: string; amount: string; currency: string; dueAt: string;
  received: string; balance: string; status: string;
  payments: { id: string; amount: string; receivedAt: string; reference: string | null }[];
};
type Invoice = DirectoryInvoice;
const number = (i: Invoice) => "INV-" + String(i.number).padStart(4, "0");
const statusClass = (status: string) => status === "Paid" ? "bg-emerald-50 text-emerald-700" : status === "Overdue" ? "bg-rose-50 text-rose-700" : "bg-blue-50 text-primary";
const badge = (status: string) => <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-semibold ${statusClass(status)}`}>{status}</span>;
const button = "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50";
const field = "mt-1 w-full rounded-md border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-primary";
const today = () => new Date().toISOString().slice(0, 10);
const dateLabel = (value: string, format: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match) return format.replace("YYYY", match[1]).replace("MM", match[2]).replace("DD", match[3]);
  const date = new Date(value + "T12:00:00");
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

export function InvoiceDirectory({ sharedInvoices }: { sharedInvoices?: DirectoryInvoice[] } = {}) {
  const { dateFormat } = useSystemPreferences();
  const clientView = sharedInvoices !== undefined;
  const [invoices, setInvoices] = useState<Invoice[]>(sharedInvoices ?? []);
  const [selectedId, setSelectedId] = useState(sharedInvoices?.[0]?.id ?? "");
  const [loading, setLoading] = useState(!clientView);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [recording, setRecording] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [amount, setAmount] = useState("");
  const [receivedAt, setReceivedAt] = useState(today);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await dashboardFetch("/api/billing", { cache: "no-store" });
    const result = await response.json() as { invoices?: Invoice[]; error?: string };
    if (!response.ok) throw new Error(result.error || "Could not load invoices.");
    const rows = result.invoices ?? [];
    setInvoices(rows);
    setSelectedId(current => rows.some(i => i.id === current) ? current : rows[0]?.id ?? "");
  }, []);
  useEffect(() => {
    if (clientView) return;
    const controller = new AbortController();
    void dashboardFetch("/api/billing", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const result = await response.json() as { invoices?: Invoice[]; error?: string };
        if (!response.ok) throw new Error(result.error || "Could not load invoices.");
        if (!controller.signal.aborted) {
          const rows = result.invoices ?? [];
          setInvoices(rows); setSelectedId(rows[0]?.id ?? "");
        }
      })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [clientView]);

  const selected = invoices.find(i => i.id === selectedId);
  const select = useCallback((i: Invoice) => {
    setSelectedId(i.id); setRecording(false); setSharing(false); setError(""); setMessage("");
  }, []);
  const columns = useMemo<DataTableColumn<Invoice>[]>(() => [
    { id: "number", header: "Invoice", cell: i => <span className="font-semibold text-slate-900">{number(i)}</span>, sortValue: i => i.number },
    { id: "client", header: "Client", cell: i => <span className="font-semibold text-slate-800">{i.clientName}</span>, sortValue: i => i.clientName },
    { id: "status", header: "Status", cell: i => badge(i.status), sortValue: i => i.status },
    { id: "due", header: "Due", cell: i => <span className="whitespace-nowrap text-slate-500">{dateLabel(i.dueAt, dateFormat)}</span>, sortValue: i => i.dueAt },
    { id: "view", header: "View", className: "w-16 text-center", cell: i => <Link href={`${clientView ? "/shared-invoices" : "/invoices"}/${i.id}`} aria-label={`View ${number(i)}`} title="View invoice" onClick={e => e.stopPropagation()} className="relative z-10 inline-flex size-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-primary"><Eye size={15}/></Link> },
  ], [clientView]);

  async function savePayment(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await dashboardFetch("/api/billing", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "payment", invoiceId: selected.id, amount, receivedAt, reference }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not save payment.");
      setRecording(false); setMessage("Payment saved."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save payment."); }
    finally { setBusy(false); }
  }
  const table = <DataTable rows={invoices} columns={columns} getRowId={i => i.id} selectedRowId={selectedId}
    onRowSelect={select} getSearchText={i => [number(i), i.clientName, i.projectName, i.status, i.currency].join(" ")}
    searchPlaceholder="Search invoices" loading={loading} title="Invoice directory"
    description={`${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"}`} emptyTitle="No invoices yet"
    emptyDescription="Create an invoice from a project or use New invoice." variant="plain"/>;
  const summary = selected && sharing ? <InvoiceSharePanel key={selected.id} id={selected.id} email={selected.clientEmail} onCancel={() => setSharing(false)} onShared={() => { void load().catch(e => setError(e.message)); }}/> : selected ? <div className="space-y-5">
    <div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><ReceiptText size={18}/></span>
      <div className="min-w-0"><h2 className="font-heading text-lg font-bold text-slate-950">{number(selected)}</h2><div className="mt-2">{badge(selected.status)}</div></div>
    </div>
    <dl className="space-y-4 border-t border-slate-200 pt-5">
      {[["Client", selected.clientName], ["Project", selected.projectName], ["Total", selected.currency + " " + selected.amount],
        ["Received", selected.currency + " " + selected.received], ["Balance", selected.currency + " " + selected.balance],
        ["Due date", dateLabel(selected.dueAt, dateFormat)]].map(([label, value]) => <div key={label}><dt className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</dt>
          <dd className="mt-1.5 break-words text-sm font-semibold text-slate-800">{label === "Due date" && <CalendarDays size={13} className="mr-1.5 inline text-slate-400"/>}{value}</dd></div>)}
    </dl>
    <div className="space-y-3 border-t border-slate-200 pt-4">
      <Link href={`${clientView ? "/shared-invoices" : "/invoices"}/${selected.id}`} className={button + " w-full"}><Eye size={15}/>View invoice</Link>
      {!clientView && <InvoiceActions key={selected.id} id={selected.id} email={selected.clientEmail} onShare={() => setSharing(true)}/>}
      {!clientView && Number(selected.balance) > 0 && (recording ? <form className="space-y-2" onSubmit={savePayment}>
        <label className="block text-xs font-semibold">Amount received<input required type="number" min=".01" max={selected.balance} step=".01" className={field} value={amount} onChange={e => setAmount(e.target.value)}/></label>
        <label className="block text-xs font-semibold">Received date<input required type="date" className={field} value={receivedAt} onChange={e => setReceivedAt(e.target.value)}/></label>
        <label className="block text-xs font-semibold">Reference<input maxLength={500} className={field} value={reference} onChange={e => setReference(e.target.value)}/></label>
        <button disabled={busy} className={button}>Save payment</button> <button type="button" onClick={() => setRecording(false)} className="text-xs text-slate-500">Cancel</button>
      </form> : <button type="button" className="text-xs font-semibold text-primary" onClick={() => { setAmount(selected.balance); setReceivedAt(today()); setReference(""); setRecording(true); }}>Record payment</button>)}
    </div>
  </div> : <div className="flex min-h-64 items-center justify-center text-center text-sm text-slate-500">Select an invoice to view its details.</div>;

  return <div className="workspace-directory-layout space-y-4">
    <WorkspacePageLayout icon={<ReceiptText size={18}/>} title="Invoices" description={clientView ? "Review invoices shared with your account." : "Review, download and share project invoices."}
      headerAction={!clientView && <Link href="/invoices/new" className={button}><Plus size={15}/>New invoice</Link>}
      leftPanel={table} rightPanel={summary} rightPanelLabel="Selected invoice details" rightPanelBreakpoint="xl"/>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
  </div>;
}
