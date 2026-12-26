"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Database, Play, Terminal } from "lucide-react";
import type { StudioTable } from "./server";

type Result = { rows: Record<string, unknown>[]; count: number; elapsed: number; action: string };
const example = 'SELECT "id", "title", "slug"\nFROM "Service"\nLIMIT 20;';
const button = "inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-slate-100";
const primary = "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";

export function DatabaseStudio() {
  const [tables, setTables] = useState<StudioTable[]>([]);
  const [selected, setSelected] = useState("Service");
  const [sql, setSql] = useState(example);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const confirm = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    fetch("/api/database", { cache: "no-store" }).then(async r => {
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setTables(data.tables);
    }).catch(() => setError("Unable to load database information."));
  }, []);

  async function run(confirmed = false) {
    if (busy || !sql.trim()) return;
    // The server independently validates the statement and requires confirmation for writes.
    const write = /^\s*(insert|update|delete)\b/i.test(sql);
    if (write && !confirmed) { setPending(true); confirm.current?.showModal(); return; }
    confirm.current?.close(); setPending(false); setBusy(true); setError("");
    try {
      const response = await fetch("/api/database", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sql, confirmed }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Query failed.");
      setResult(data);
    } catch (e) { setResult(null); setError(e instanceof Error ? e.message : "Query failed."); }
    finally { setBusy(false); }
  }
  const current = tables.find(t => t.name === selected);
  const columns = result?.rows.length ? Object.keys(result.rows[0]) : [];
  return <div className="workspace-directory-layout space-y-4">
    <section className="overflow-hidden rounded-md border border-border bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
        <div className="flex items-start gap-3"><span className="rounded-md bg-blue-50 p-2.5 text-primary"><Database size={20}/></span><div><h1 className="font-heading text-xl font-bold">Database</h1><p className="mt-1 text-sm text-slate-500">Run queries against available database tables.</p></div></div>
        <Link className={button} href="/database/guide"><BookOpen size={16}/> Guide</Link>
      </header>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5 p-5">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold"><Terminal size={17} className="text-primary"/> SQL terminal</h2><span className="text-xs text-slate-500">PostgreSQL</span></div>
          <textarea aria-label="SQL query" spellCheck={false} value={sql} onChange={e => setSql(e.target.value)} onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void run(); } }}
            className="min-h-64 w-full resize-y rounded-md border border-slate-300 bg-slate-950 p-4 font-mono text-sm leading-6 text-slate-100 outline-none focus:ring-2 focus:ring-primary"/>
          <div className="flex flex-wrap items-center gap-3"><button className={primary} disabled={busy || !sql.trim()} onClick={() => void run()}><Play size={15}/>{busy ? "Running…" : "Run query"}</button><button className={button} onClick={() => { setSql(""); setResult(null); setError(""); }}>Clear</button><span className="text-xs text-slate-500">Ctrl / Cmd + Enter</span></div>
          {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="rounded-md border border-border">
            <div className="flex items-center justify-between border-b border-border px-4 py-3"><h3 className="text-sm font-semibold">Results</h3>{result && <span className="text-xs text-slate-500">{result.count} rows · {result.elapsed} ms</span>}</div>
            {result?.rows.length ? <div className="max-h-96 overflow-auto"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-100"><tr>{columns.map(c => <th key={c} className="px-3 py-2">{c}</th>)}</tr></thead><tbody>{result.rows.map((r, i) => <tr key={i} className="border-t border-border">{columns.map(c => <td key={c} className="max-w-80 break-words px-3 py-2 align-top">{r[c] == null ? "NULL" : typeof r[c] === "object" ? JSON.stringify(r[c]) : String(r[c])}</td>)}</tr>)}</tbody></table></div>
              : <p className="p-4 text-sm text-slate-500">{result ? "Query completed. No rows returned." : "Run a query to see results here."}</p>}
          </div>
        </div>
        <aside className="min-w-0 border-t border-border p-5 lg:border-l lg:border-t-0">
          <h2 className="font-semibold">Database information</h2>
          <p className="mt-2 text-sm text-slate-500">PostgreSQL · public schema</p>
          <div className="mt-5 border-t border-border pt-4"><label className="text-xs font-medium text-slate-500" htmlFor="studio-table">Available tables</label>
            <select id="studio-table" className="mt-2 w-full rounded-md border border-border bg-white p-2 text-sm" value={selected} onChange={e => setSelected(e.target.value)}>{tables.map(t => <option key={t.name}>{t.name}</option>)}</select>
            {current && <><p className="mt-2 text-xs text-slate-500">{current.writable ? "Read and write" : "Read only"}</p><ul className="mt-3 divide-y divide-border">{current.columns.map(c => <li key={c.name} className="flex justify-between gap-2 py-2 text-xs"><span className="break-all font-mono">{c.name}</span><span className="text-slate-500">{c.type}</span></li>)}</ul>
              <button className={button + " mt-3 w-full"} onClick={() => setSql('SELECT * FROM "' + current.name + '" LIMIT 20;')}>Use SELECT template</button></>}
          </div>
        </aside>
      </div>
    </section>
    <dialog ref={confirm} onClose={() => setPending(false)} className="m-auto w-[min(92vw,420px)] rounded-lg border border-border bg-white p-6 shadow-xl backdrop:bg-black/40">
      <h2 className="font-bold">Confirm database change</h2><p className="mt-2 text-sm text-slate-600">This query will modify live records and may affect related data. Review the query before continuing.</p>
      <div className="mt-5 flex justify-end gap-2"><button className={button} onClick={() => confirm.current?.close()}>Cancel</button><button disabled={!pending} className={primary} onClick={() => void run(true)}>Run change</button></div>
    </dialog>
  </div>;
}
