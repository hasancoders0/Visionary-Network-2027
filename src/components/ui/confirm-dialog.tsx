"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Trash2, X } from "lucide-react";

export function ConfirmDialog({ open, title, description, confirmLabel = "Delete", busy = false, onCancel, onConfirm }: {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    return () => { if (dialog.open) dialog.close(); };
  }, [open]);
  return <dialog ref={ref} aria-label={title} onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}
    onClick={(event) => { if (event.target === event.currentTarget && !busy) onCancel(); }}
    className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-950/40 sm:p-6">
    <div className="flex items-start justify-between gap-4">
      <div className="flex size-10 items-center justify-center rounded-md bg-rose-50 text-rose-600"><Trash2 size={18}/></div>
      <button type="button" disabled={busy} onClick={onCancel} aria-label="Close dialog" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"><X size={18}/></button>
    </div>
    <h2 className="mt-4 font-heading text-lg font-bold">{title}</h2>
    <div className="mt-2 text-sm leading-6 text-slate-600">{description}</div>
    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <button type="button" autoFocus disabled={busy} onClick={onCancel} className="h-10 rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
      <button type="button" disabled={busy} onClick={onConfirm} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"><Trash2 size={14}/>{busy ? "Removing…" : confirmLabel}</button>
    </div>
  </dialog>;
}
