"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { formatNotificationHour } from "@/features/follow-ups/notification-hour";

export function HourPicker({ value, onChange, disabled = false }: {
  value: number; onChange: (hour: number) => void; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const panelId = useId();
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node) && !panel.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    function reposition() {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(340, window.innerWidth - 32);
      const height = 190;
      setPosition({
        left: Math.max(16, Math.min(rect.right - width, window.innerWidth - width - 16)),
        top: rect.bottom + height + 8 <= window.innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - height - 8),
      });
    }
    reposition();
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open]);
  return <div ref={root} className="relative inline-block">
    <button ref={trigger} type="button" disabled={disabled} aria-label={`Reminder hour: ${formatNotificationHour(value)}`}
      aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}
      className="inline-flex h-10 items-center gap-3 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 hover:border-primary focus-visible:outline-primary disabled:opacity-50">
      {formatNotificationHour(value)}<ChevronDown size={15} className={open ? "rotate-180" : ""}/>
    </button>
    {open && createPortal(<div ref={panel} id={panelId} role="group" aria-label="Choose reminder hour" style={position}
      className="fixed z-50 w-[min(340px,calc(100vw-32px))] rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
      <div className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: 24 }, (_, hour) => <button key={hour} type="button" aria-pressed={value === hour}
          onClick={() => { onChange(hour); setOpen(false); trigger.current?.focus(); }}
          className={`h-9 rounded-md text-xs font-semibold transition focus-visible:outline-primary ${value === hour ? "bg-primary text-white" : "bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-primary"}`}>
          {formatNotificationHour(hour)}
        </button>)}
      </div>
    </div>, document.body)}
  </div>;
}
