"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Download, Mail, Pencil, Send, Share2, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const action = "inline-flex h-9 items-center justify-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const primary = "inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50";
const field = "mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary";
type Client = { id: string; fullName: string; companyName: string | null; email: string | null; user: { email: string | null } | null };

export function InvoiceSharePanel({ id, email, onCancel, onShared }: { id: string; email: string | null; onCancel: () => void; onShared?: () => void }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState("");
  const [loading, setLoading] = useState(true);
  const [emailOpen, setEmailOpen] = useState(false);
  const [recipient, setRecipient] = useState(email ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    dashboardFetch(`/api/invoices/${id}/share`, { signal: controller.signal, cache: "no-store" })
      .then(async r => { const data = await r.json(); if (!r.ok) throw new Error(data.error || "Could not load clients."); return data as { clients: Client[]; selectedClientId: string }; })
      .then(data => { if (!controller.signal.aborted) {
        setClients(data.clients); setClientId(data.selectedClientId);
        const selected = data.clients.find(c => c.id === data.selectedClientId);
        if (selected) setRecipient(selected.user?.email ?? selected.email ?? "");
      } })
      .catch(e => { if (!controller.signal.aborted) setMessage(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);
  async function send(kind: "client" | "email") {
    setBusy(true); setMessage("");
    try {
      const r = await dashboardFetch(`/api/invoices/${id}/${kind === "client" ? "share" : "email"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kind === "client" ? { clientId } : { to: recipient }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not share invoice.");
      setMessage(kind === "client" ? "Invoice shared with client." : "Invoice email sent.");
      if (kind === "client") onShared?.();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not share invoice."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-4">
    <h2 className="font-heading text-base font-bold text-slate-900">Share invoice</h2>
    <label className="block text-xs font-semibold text-slate-700">Registered client
      <select className={field} value={clientId} disabled={loading || busy} onChange={e => {
        setClientId(e.target.value);
        const selected = clients.find(c => c.id === e.target.value);
        setRecipient(selected?.user?.email ?? selected?.email ?? email ?? "");
      }}>
        <option value="">{loading ? "Loading clients…" : "Select a client"}</option>
        {clients.map(c => <option key={c.id} value={c.id}>{c.fullName}{c.companyName ? " · " + c.companyName : ""}</option>)}
      </select>
    </label>
    {!loading && !clients.length && <p className="text-xs text-slate-500">No active registered clients available.</p>}
    <div className="flex flex-wrap gap-2">
      <a className={action} href={`/api/invoices/${id}/pdf`}><Download size={14}/>Download</a>
      <button type="button" className={action} onClick={() => setEmailOpen(!emailOpen)}><Mail size={14}/>Email</button>
    </div>
    {emailOpen && <form className="space-y-2" onSubmit={e => { e.preventDefault(); void send("email"); }}>
      <label className="block text-xs font-semibold">Recipient email<input required type="email" className={field} value={recipient} onChange={e => setRecipient(e.target.value)}/></label>
      <button className={action} disabled={busy}>Send email</button>
    </form>}
    {message && <p role="status" className="text-xs text-slate-600">{message}</p>}
    <button type="button" className={primary} disabled={!clientId || busy} onClick={() => void send("client")}><Send size={15}/>{busy ? "Working…" : "Send to client"}</button>
    <button type="button" className={action + " w-full"} onClick={onCancel}>Back</button>
  </div>;
}

export function InvoiceActions({ id, email, onDeleted, onShared, onShare, allowDelete = false }: { id: string; email: string | null; onDeleted?: () => void; onShared?: () => void; onShare?: () => void; allowDelete?: boolean }) {
  const router = useRouter();
  const [sharing, setSharing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function remove() {
    setBusy(true); setMessage("");
    try {
      const res = await dashboardFetch(`/api/invoices/${id}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Delete failed.");
      onDeleted?.();
      if (allowDelete) { router.push("/invoices"); router.refresh(); }
    } catch (e) { setMessage(e instanceof Error ? e.message : "Delete failed."); }
    finally { setBusy(false); setConfirmDelete(false); }
  }
  if (sharing) return <InvoiceSharePanel id={id} email={email} onCancel={() => setSharing(false)} onShared={onShared}/>;
  return <div className="space-y-3">
    <Link href={`/invoices/${id}/edit`} className={action + " w-full"}><Pencil size={15}/>Edit invoice</Link>
    <button type="button" className={primary} onClick={() => onShare ? onShare() : setSharing(true)}><Share2 size={15}/>Share</button>
    {(onDeleted || allowDelete) && <button type="button" disabled={busy} className={action + " text-rose-700"} onClick={() => setConfirmDelete(true)}><Trash2 size={14}/>Delete</button>}
    {message && <p role="status" className="text-xs text-rose-700">{message}</p>}
    <ConfirmDialog open={confirmDelete} title="Delete invoice?" description="This invoice will be permanently deleted. Its number can be reused."
      confirmLabel="Delete invoice" busy={busy} onCancel={() => setConfirmDelete(false)} onConfirm={() => void remove()}/>
  </div>;
}
