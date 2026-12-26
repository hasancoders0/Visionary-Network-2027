"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";

export type DataTableColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number | null | undefined;
  searchValue?: (row: T) => string | number | null | undefined;
  className?: string;
};

type DataTableProps<T> = {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;
  getRowHref?: (row: T) => string | undefined;
  selectedRowId?: string;
  onRowSelect?: (row: T) => void;
  getSearchText?: (row: T) => string;
  searchPlaceholder?: string;
  loading?: boolean;
  title?: string;
  description?: string;
  compactToolbar?: boolean;
  toolbarBeforeSearch?: ReactNode;
  toolbarLeadingAction?: ReactNode;
  toolbarAction?: ReactNode;
  inlineRow?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  variant?: "card" | "plain";
};

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  getRowHref,
  selectedRowId,
  onRowSelect,
  getSearchText,
  searchPlaceholder = "Search records",
  loading = false,
  title = "Records",
  description,
  compactToolbar = false,
  toolbarBeforeSearch,
  toolbarLeadingAction,
  toolbarAction,
  inlineRow,
  emptyTitle = "No records yet",
  emptyDescription = "Records will appear here when they are available.",
  emptyAction,
  variant = "card",
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ id: string; direction: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const filtered = needle
      ? rows.filter((row) => {
          const values = [getSearchText?.(row), ...columns.map((column) => column.searchValue?.(row))];
          return values.some((value) => String(value ?? "").toLocaleLowerCase().includes(needle));
        })
      : [...rows];

    if (!sort) return filtered;
    const column = columns.find((item) => item.id === sort.id);
    if (!column?.sortValue) return filtered;
    return filtered.sort((left, right) => {
      const a = column.sortValue?.(left);
      const b = column.sortValue?.(right);
      const comparison = typeof a === "number" && typeof b === "number"
        ? a - b
        : String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true, sensitivity: "base" });
      return sort.direction === "asc" ? comparison : -comparison;
    });
  }, [columns, getSearchText, query, rows, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, totalPages - 1);
  const pageRows = filteredRows.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  function toggleSort(column: DataTableColumn<T>) {
    if (!column.sortValue) return;
    setPage(0);
    setSort((current) => current?.id === column.id
      ? { id: column.id, direction: current.direction === "asc" ? "desc" : "asc" }
      : { id: column.id, direction: "asc" });
  }

  return (
    <section className={variant === "card" ? "overflow-hidden rounded-md border border-border bg-white shadow-sm" : "overflow-hidden bg-transparent"}>
      <div className={compactToolbar ? "border-b border-slate-100 p-4" : "flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"}>
        {!compactToolbar && <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
        </div>}
        <div className={compactToolbar ? "flex min-w-0 flex-wrap items-center gap-2" : "flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end"}>
          {toolbarLeadingAction}
          {toolbarBeforeSearch}
          <label className={compactToolbar ? "relative block min-w-40 flex-1" : "relative block w-full sm:w-64"}>
            <Search size={14} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(0); }}
              className="h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10"
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
          </label>
          {toolbarAction}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading records">
          <div className="h-9 animate-pulse rounded bg-slate-100" />
          <div className="h-12 animate-pulse rounded bg-slate-50" />
          <div className="h-12 animate-pulse rounded bg-slate-50" />
        </div>
      ) : pageRows.length || inlineRow ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="bg-slate-50/80">
              <tr>
                {columns.map((column) => {
                  const active = sort?.id === column.id;
                  const SortIcon = active ? (sort.direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
                  return (
                    <th key={column.id} scope="col" aria-sort={active ? sort.direction === "asc" ? "ascending" : "descending" : column.sortValue ? "none" : undefined} className={`whitespace-nowrap px-4 py-3 text-[10px] font-bold uppercase tracking-[.12em] text-slate-500 ${column.className ?? ""}`}>
                      {column.sortValue ? (
                        <button type="button" onClick={() => toggleSort(column)} className="inline-flex items-center gap-1.5 transition hover:text-primary">
                          {column.header}<SortIcon size={12} aria-hidden="true" />
                        </button>
                      ) : column.header}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inlineRow}
              {pageRows.map((row) => {
                const rowHref = getRowHref?.(row);
                return (
                  <tr key={getRowId(row)} data-click-feedback={rowHref || onRowSelect ? "row" : undefined} aria-selected={onRowSelect ? selectedRowId === getRowId(row) : undefined} tabIndex={onRowSelect ? 0 : undefined} onClick={onRowSelect ? (event) => { if (event.target instanceof Element && event.target.closest("button, a, select, input, [role='button']")) return; onRowSelect(row); } : undefined} onKeyDown={onRowSelect ? (event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onRowSelect(row); } } : undefined} className={`relative transition-colors hover:bg-slate-50/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-[-2px] ${rowHref || onRowSelect ? "cursor-pointer" : ""} ${onRowSelect && selectedRowId === getRowId(row) ? "bg-blue-50/70 hover:bg-blue-50" : ""}`}>
                    {columns.map((column, index) => (
                      <td key={column.id} className={`px-4 py-3.5 align-middle text-xs text-slate-600 ${column.className ?? ""}`}>
                        {rowHref && index === 0
                          ? <Link href={rowHref} data-row-link="true" className="font-semibold text-slate-900 after:absolute after:inset-0 after:z-10 focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-primary">{column.cell(row)}</Link>
                          : column.cell(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center">
          <h4 className="text-sm font-bold text-slate-900">{query ? "No matching records" : emptyTitle}</h4>
          <p className="mt-2 max-w-md text-xs leading-5 text-slate-500">{query ? "Try a different search term." : emptyDescription}</p>
          {!query && emptyAction && <div className="mt-4">{emptyAction}</div>}
        </div>
      )}

      {!loading && filteredRows.length > 10 && (
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-[11px] text-slate-500">Rows per page
            <select aria-label="Rows per page" value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(0); }} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700">
              {[10, 20, 50].map(size => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
            <button type="button" onClick={() => setPage((current) => Math.max(0, current - 1))} disabled={currentPage === 0} aria-label="Previous page" className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={14} />Previous</button>
            <span className="min-w-14 text-center text-[11px] tabular-nums text-slate-500">{currentPage + 1} / {totalPages}</span>
            <button type="button" onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))} disabled={currentPage >= totalPages - 1} aria-label="Next page" className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Next<ChevronRight size={14} /></button>
          </div>
        </div>
      )}
    </section>
  );
}
