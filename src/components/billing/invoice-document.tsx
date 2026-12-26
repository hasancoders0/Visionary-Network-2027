import type { InvoiceSnapshot } from "@/features/billing/invoice-snapshot";
import type { InvoiceItem } from "@/features/billing/invoice-items";
import { Plus, Trash2 } from "lucide-react";

type DocumentData = InvoiceSnapshot & {
  number?: number; issued: string; due: string; items: InvoiceItem[]; currency: string; amount: string; received: string; note?: string; contactPhone?: string;
};

type Editable = {
  lockProjectName?: boolean;
  onSnapshot: (key: keyof InvoiceSnapshot, value: string) => void;
  onDue: (value: string) => void;
  onIssued: (value: string) => void;
  onReceived: (value: string) => void;
  onItem: (index: number, key: keyof InvoiceItem, value: string) => void;
  onAddItem: () => void;
  onRemoveItem: (index: number) => void;
};

const inlineField = "min-w-0 rounded-none border-0 border-b border-transparent bg-transparent p-0 text-inherit outline-none focus:border-primary focus:bg-transparent focus:outline-none focus:ring-0 focus:shadow-none";

export function InvoiceDocument({ data, editing }: { data: DocumentData; editing?: Editable }) {
  const money = (value: string) => [data.currency, value].filter(Boolean).join(" ");
  const total = Number(data.amount) || 0;
  const balance = total - (Number(data.received) || 0);
  const snapshotField = (key: keyof InvoiceSnapshot, label: string, className = "") => editing && !(key === "projectName" && editing.lockProjectName)
    ? <input aria-label={label} placeholder={label} required={key === "clientName" || key === "projectName"} maxLength={180}
        type={key === "clientEmail" ? "email" : "text"} className={inlineField + " w-full " + className}
        value={data[key]} onChange={e => editing.onSnapshot(key, e.target.value)}/>
    : <p className={className}>{data[key]}</p>;
  return <article aria-label="Invoice document preview"
    className={`mx-auto w-full min-w-0 max-w-[794px] rounded-sm border border-slate-200 bg-white p-[clamp(20px,5vw,64px)] text-[13px] leading-normal text-[#172033] shadow-sm ${editing ? "" : "sm:aspect-[210/297]"}`}>
    <header className="flex items-center justify-between gap-3 border-b-2 border-[#2563eb] pb-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/invoice-logo.png" alt="Visionary Network" className="w-[35%] max-w-[240px] object-contain"/>
      <div className="text-right"><h2 className="font-sans text-[clamp(22px,3vw,36px)] font-bold tracking-[.08em]">INVOICE</h2>
        <p className="mt-1 text-xs text-slate-500">{data.number ? "INV-" + String(data.number).padStart(4, "0") : "Number assigned on save"}</p></div>
    </header>
    <div className="mb-10 mt-8 grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0 space-y-1">
        <p className="pb-1 text-xs font-bold tracking-[.12em] text-[#2563eb]">BILL TO</p>
        {snapshotField("clientName", "Client name", "font-bold text-[15px]")}
        {data.companyName && <p className="text-xs text-slate-500">{data.companyName}</p>}
        {data.clientEmail && <p className="break-all text-xs text-slate-500">{data.clientEmail}</p>}
        {data.contactPhone && <p className="text-xs text-slate-500">{data.contactPhone}</p>}
        {data.projectName && <div className="flex items-start gap-1 text-xs text-slate-500"><span className="shrink-0">Project:</span><div className="min-w-0 flex-1">{snapshotField("projectName", "Project name", "break-words")}</div></div>}
      </div>
      <div className="space-y-1">
        <p className="pb-1 text-xs font-bold tracking-[.12em] text-[#2563eb]">INVOICE DETAILS</p>
        {editing ? <>
          <label className="flex items-center gap-1">Issued: <input aria-label="Issue date" required type="text" pattern="\d{4}-\d{2}-\d{2}" title="YYYY-MM-DD" className={inlineField + " w-[8ch] min-w-[10ch]"} value={data.issued} onChange={e => editing.onIssued(e.target.value)}/></label>
          <label className="flex items-center gap-1 text-xs text-slate-500">Due: <input aria-label="Due date" required type="text" pattern="\d{4}-\d{2}-\d{2}" title="YYYY-MM-DD" className={inlineField + " w-[10ch]"} value={data.due} onChange={e => editing.onDue(e.target.value)}/></label>
        </> : <><p>Issued: {data.issued}</p><p className="text-xs text-slate-500">Due: {data.due}</p></>}
      </div>
    </div>
    <div className="flex justify-between gap-3 bg-[#eff6ff] px-4 py-3 text-xs font-bold text-[#1d4ed8]"><span>DESCRIPTION</span><span>AMOUNT</span></div>
    {data.items.map((item, index) => <div key={index} className="group relative flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-3 text-[13px]">
      {editing ? <textarea aria-label={`Item ${index + 1} description`} placeholder="Item description" required maxLength={2000} rows={1} className={inlineField + " flex-1 resize-none [field-sizing:content]"} value={item.description} onChange={e => editing.onItem(index, "description", e.target.value)}/> : <span className="min-w-0 whitespace-pre-wrap break-words">{item.description}</span>}
      {editing ? <label className="flex shrink-0 items-center gap-1">{data.currency}<input aria-label={`Item ${index + 1} amount`} required type="number" min=".01" step=".01" className={inlineField + " w-20 text-right [appearance:textfield]"} value={item.amount} onChange={e => editing.onItem(index, "amount", e.target.value)}/></label> : <span className="shrink-0">{money(Number(item.amount).toFixed(2))}</span>}
      {editing && <button type="button" aria-label={`Remove item ${index + 1}`} title="Remove item" disabled={data.items.length === 1} onClick={() => editing.onRemoveItem(index)} className="absolute -right-5 top-2 rounded p-1 text-slate-400 opacity-0 focus:opacity-100 group-hover:opacity-100 hover:text-rose-700 disabled:hidden"><Trash2 size={14}/></button>}
    </div>)}
    {editing && <button type="button" disabled={data.items.length >= 100} onClick={editing.onAddItem} className="mt-2 inline-flex items-center gap-1 rounded px-1 py-1 text-xs font-semibold text-primary hover:bg-blue-50"><Plus size={13}/>Add item</button>}
    <div className="ml-auto mt-6 w-full max-w-[306px] text-[13px]">
      <p className="flex justify-between gap-2 px-3 py-2.5"><span>Total</span><span>{money(total.toFixed(2))}</span></p>
      <div className="flex items-center justify-between gap-2 px-3 py-2.5"><span>Received</span>{editing ? <label className="flex items-center gap-1">{data.currency}<input aria-label="Received payment" required type="number" min="0" max={total} step=".01" className={inlineField + " w-16 text-right [appearance:textfield]"} value={data.received} onChange={e => editing.onReceived(e.target.value)}/></label> : <span>{money((Number(data.received) || 0).toFixed(2))}</span>}</div>
      <p className="flex justify-between gap-2 bg-[#2563eb] p-3 font-bold text-white"><span>Balance due</span><span>{money(balance.toFixed(2))}</span></p>
    </div>
    {data.note && <div className="mt-8 whitespace-pre-wrap break-words text-xs text-slate-600"><p className="mb-1 font-bold tracking-wider text-primary">NOTE</p>{data.note}</div>}
  </article>;
}
