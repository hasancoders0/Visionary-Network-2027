"use client";

import { useState } from "react";
import { DatabaseBackup, Download, Upload, ListChecks } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";

type Comparison = { table: string; added: number; changed: number; identical: number; databaseOnly: number };

export function DatabaseBackupSettings() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"keep" | "overwrite">("keep");
  const [confirmation, setConfirmation] = useState("");
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [report, setReport] = useState<Comparison[] | null>(null);
  const [token, setToken] = useState("");
  function resetCheck() { setReport(null); setToken(""); setConfirmation(""); }
  async function download() {
    setBusy(true); setMessage(null);
    try {
      const response = await fetch("/api/system-settings/backup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "download" }) });
      if (!response.ok) throw new Error((await response.json()).error || "Backup failed.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a"); link.href = url; link.download = `vnet-database-${new Date().toISOString().slice(0,10)}.json`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage({ text: "JSON backup download started." });
    } catch (error) { setMessage({ error: true, text: error instanceof Error ? error.message : "Backup failed." }); }
    finally { setBusy(false); }
  }
  async function checkStatus() {
    if (!file) return;
    setBusy(true); setMessage(null); resetCheck();
    try {
      const form = new FormData(); form.set("file", file); form.set("action", "check");
      const response = await fetch("/api/system-settings/backup", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Comparison failed.");
      setReport(data.report); setToken(data.token);
    } catch (error) { setMessage({ error: true, text: error instanceof Error ? error.message : "Comparison failed." }); }
    finally { setBusy(false); }
  }
  async function restore() {
    if (!file || !token || confirmation !== "RESTORE") return;
    setBusy(true); setMessage(null);
    try {
      const form = new FormData(); form.set("file", file); form.set("mode", mode); form.set("confirmation", confirmation); form.set("token", token);
      const response = await fetch("/api/system-settings/backup", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Restore failed.");
      setMessage({ text: `Restore completed. ${data.affected} records inserted or updated.` });
      setRestoreOpen(false); setFile(null); setFileKey(k => k + 1); resetCheck();
    } catch (error) { setMessage({ error: true, text: error instanceof Error ? error.message : "Restore failed." }); }
    finally { setBusy(false); }
  }
  const select = "block w-full rounded-md border border-border bg-white px-3 py-2 text-sm";
  const totals = report?.reduce((sum, row) => ({ added: sum.added + row.added, changed: sum.changed + row.changed, identical: sum.identical + row.identical, databaseOnly: sum.databaseOnly + row.databaseOnly }), { added: 0, changed: 0, identical: 0, databaseOnly: 0 });
  return <section className="space-y-4 border-t border-border pt-6">
    <h2 className="flex items-center gap-2 font-semibold"><DatabaseBackup size={18}/>Backup and restore</h2>
    <p className="text-sm leading-6 text-slate-600">Download database records as JSON to your computer or restore a JSON backup. No server storage is required.</p>
    {message && <p role={message.error ? "alert" : "status"} className={`rounded-md border p-3 text-sm ${message.error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{message.text}</p>}
    <div className="flex flex-wrap gap-2">
      <ActionButton size="sm" variant="outline" disabled={busy} loading={busy && !restoreOpen} onClick={download} icon={<Download size={15}/>} iconPosition="left">Download JSON backup</ActionButton>
      <ActionButton size="sm" variant="outline" disabled={busy} onClick={() => { setRestoreOpen(!restoreOpen); resetCheck(); setMessage(null); }} icon={<Upload size={15}/>} iconPosition="left">Upload and restore</ActionButton>
    </div>
    {restoreOpen && <div className="space-y-3 rounded-md border border-amber-200 bg-amber-50/50 p-4">
      <label className="block space-y-1 text-sm font-medium"><span>JSON backup file (max 64 MB)</span>
        <input disabled={busy} key={fileKey} type="file" accept=".json,application/json" onChange={e => { const f = e.target.files?.[0] || null; setFile(f && f.size <= 64*1024*1024 ? f : null); resetCheck(); setMessage(f && f.size > 64*1024*1024 ? { error: true, text: "File exceeds 64 MB." } : null); }} className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-white file:px-3 file:py-2"/>
      </label>
      <ActionButton size="sm" variant="outline" disabled={busy || !file} loading={busy && !report} onClick={checkStatus} icon={<ListChecks size={15}/>} iconPosition="left">{busy && !report ? "Checking…" : "Check status"}</ActionButton>
      {report && totals && <div className="space-y-3 rounded-md border border-border bg-white p-4">
        <h3 className="font-semibold">Comparison report</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["New in backup", totals.added], ["Changed", totals.changed], ["Identical", totals.identical], ["Database only", totals.databaseOnly]].map(([label, value]) =>
            <div key={label} className="rounded-md border border-border bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-semibold">{value}</p></div>)}
        </div>
        <div className="max-h-64 overflow-auto"><table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-slate-100"><tr>{["Table", "New", "Changed", "Identical", "DB only"].map(h => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
          <tbody>{report.map(row => <tr key={row.table} className="border-t border-border"><td className="px-2 py-2 font-medium">{row.table}</td>{[row.added,row.changed,row.identical,row.databaseOnly].map((n,i) => <td key={i} className="px-2 py-2">{n}</td>)}</tr>)}</tbody>
        </table></div>
        <p className="text-xs text-slate-500">Comparison uses primary keys. Database-only records remain untouched in both restore modes. Data may change after this check.</p>
      </div>}
      {report && <>
      <label className="block space-y-1 text-sm font-medium"><span>Existing records</span><select className={select} value={mode} onChange={e => { setMode(e.target.value as typeof mode); setConfirmation(""); }}>
        <option value="keep">Keep existing records, add missing records</option><option value="overwrite">Overwrite matching records, add missing records</option>
      </select></label>
      <p className="text-sm text-amber-900">{mode === "overwrite" ? "Matching primary keys will be updated from the backup. Records absent from the backup will remain untouched." : "Existing records will remain untouched. Only missing records will be inserted."}</p>
      <label className="block space-y-1 text-sm font-medium"><span>Type RESTORE to confirm this change</span><input className={select} value={confirmation} onChange={e => setConfirmation(e.target.value)} placeholder="RESTORE"/></label>
      <ActionButton size="sm" disabled={busy || !token || confirmation !== "RESTORE"} loading={busy} onClick={restore}>{busy ? "Restoring…" : "Confirm restore"}</ActionButton>
      </>}
    </div>}
    <p className="text-xs leading-5 text-slate-500">JSON backups contain sensitive account data. Keep them secure. Database schema and uploaded media files are backed up separately.</p>
  </section>;
}
