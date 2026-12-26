"use client";

import { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export type ActionNotice = { text: string; kind: "success" | "error" };

export function ActionFeedback({ notice, onDismiss }: { notice: ActionNotice | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(onDismiss, 8000);
    return () => window.clearTimeout(timer);
  }, [notice, onDismiss]);
  if (!notice) return null;
  const success = notice.kind === "success";
  const Icon = success ? CheckCircle2 : AlertCircle;
  return <div role={success ? "status" : "alert"} className={`fixed bottom-6 right-6 z-[100] flex max-w-[min(26rem,calc(100vw-3rem))] items-start gap-3 rounded-lg border p-4 shadow-lg ${success ? "border-emerald-300 bg-emerald-50 text-emerald-950" : "border-rose-300 bg-rose-50 text-rose-950"}`}>
    <Icon size={22} className="shrink-0"/>
    <div className="flex-1"><p className="font-bold text-sm">{success ? "Action completed" : "Action failed"}</p><p className="mt-1 text-sm leading-5">{notice.text}</p></div>
    <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="rounded p-1 hover:bg-black/5"><X size={16}/></button>
  </div>;
}
