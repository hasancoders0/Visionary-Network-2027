"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Database, RefreshCw, Search } from "lucide-react";

type TableData = { name: string; count: number; rows: Record<string, unknown>[] };
const headlineFields = ["title", "name", "contactName", "fullName", "siteTitle", "id"];
const safeValue = (value: unknown) => typeof value === "string" ? value : value == null ? "—" : typeof value === "object" ? JSON.stringify(value) : String(value);

export function DatabaseRecordExplorer() {
  const [tables, setTables] = useState<TableData[]>([]);
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadTables = useCallback(async () => {
    try {
      const response = await dashboardFetch("/api/admin/database-records", { cache: "no-store" });
      const result = await response.json() as { tables?: TableData[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load database records.");
      const nextTables = result.tables ?? [];
      setTables(nextTables);
      setSelected((current) => nextTables.some((table) => table.name === current) ? current : nextTables[0]?.name ?? "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load database records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void loadTables(), 0);
    return () => window.clearTimeout(initial);
  }, [loadTables]);

  const activeTable = tables.find((table) => table.name === selected);
  const visibleRows = useMemo(() => (activeTable?.rows ?? []).filter((row) => JSON.stringify(row).toLowerCase().includes(search.trim().toLowerCase())), [activeTable, search]);
  const totalRecords = tables.reduce((total, table) => total + table.count, 0);

  return <div className="space-y-5">
    <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><Database size={20}/></span><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Database review</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-slate-950">Database records</h1><p className="mt-1 text-sm leading-5 text-slate-500">Review the seeded and saved records across the project tables.</p></div></div>
        <button type="button" onClick={() => { setLoading(true); setError(""); void loadTables(); }} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/>Refresh records</button>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4"><div className="rounded-md border border-slate-100 bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tables</p><p className="mt-1 text-xl font-bold text-slate-900">{tables.length}</p></div><div className="rounded-md border border-slate-100 bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Records</p><p className="mt-1 text-xl font-bold text-slate-900">{totalRecords}</p></div><div className="rounded-md border border-slate-100 bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tables loaded</p><p className="mt-1 text-xl font-bold text-slate-900">All rows</p></div><div className="rounded-md border border-emerald-100 bg-emerald-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Access</p><p className="mt-1 text-sm font-bold text-emerald-900">Administrator</p></div></div>
    </section>

    {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

    <section className="overflow-hidden rounded-md border border-border bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2">{tables.map((table) => <button key={table.name} type="button" onClick={() => { setSelected(table.name); setSearch(""); }} aria-pressed={selected === table.name} className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold transition ${selected === table.name ? "border-blue-200 bg-blue-50 text-primary" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>{table.name}<span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px]">{table.count}</span></button>)}</div><label className="relative block w-full sm:max-w-xs"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-primary" placeholder="Search selected table"/></label></div>
      <div className="border-b border-slate-100 px-4 py-3"><h2 className="text-sm font-bold text-slate-900">{activeTable?.name ?? "Database tables"}</h2><p className="mt-1 text-xs text-slate-500">{activeTable?.count ?? 0} total records · showing {visibleRows.length} matching rows</p></div>
      {loading ? <div className="p-10 text-center text-sm text-slate-500">Loading database records…</div> : visibleRows.length ? <div className="divide-y divide-slate-100">{visibleRows.map((row, index) => {
        const headlineKey = headlineFields.find((key) => row[key] != null);
        const headline = headlineKey ? safeValue(row[headlineKey]) : `Record ${index + 1}`;
        const subline = safeValue(row.email ?? row.slug ?? row.status ?? row.contentType ?? row.id);
        return <details key={String(row.id ?? index)} className="group px-4 py-3"><summary className="flex cursor-pointer list-none items-center justify-between gap-4"><span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{headline}</span><span className="mt-1 block truncate text-xs text-slate-500">{subline}</span></span><span className="shrink-0 text-xs font-semibold text-primary group-open:text-slate-500">View fields</span></summary><dl className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(row).map(([key, value]) => <div key={key} className="min-w-0 rounded-md bg-slate-50 p-3"><dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}</dt><dd className="mt-1 break-words text-xs leading-5 text-slate-700">{safeValue(value)}</dd></div>)}</dl></details>;
      })}</div> : <div className="p-12 text-center"><p className="text-sm font-bold text-slate-900">{loading ? "Loading records" : "No records found"}</p><p className="mt-2 text-xs text-slate-500">{search ? "Try a different search." : "This table is empty in the connected database."}</p></div>}
    </section>
  </div>;
}
