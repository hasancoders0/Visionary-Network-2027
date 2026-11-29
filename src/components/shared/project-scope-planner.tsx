"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Check, Code2, Globe2, Search, Sparkles } from "lucide-react";

const goals = [
  { id: "website", label: "Create or improve a website", icon: Globe2, detail: "Pages, content, and a clear visitor journey" },
  { id: "application", label: "Build a web application", icon: Code2, detail: "User roles, workflows, and product features" },
  { id: "seo", label: "Improve search visibility", icon: Search, detail: "Technical, content, and local search priorities" },
  { id: "marketing", label: "Reach more customers online", icon: BarChart3, detail: "Campaigns, landing pages, and measurement" },
];

export function ProjectScopePlanner() {
  const [selected, setSelected] = useState<string[]>([]);
  const selectedGoals = useMemo(() => goals.filter((goal) => selected.includes(goal.id)), [selected]);

  function toggleGoal(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return (
    <div className="overflow-hidden rounded-md border border-border bg-white shadow-xl shadow-blue-950/5">
      <div className="border-b border-border bg-slate-50/80 px-5 py-5 sm:px-7">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-md bg-blue-100 text-primary"><Sparkles size={19} /></span>
          <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">Interactive planner</p><h2 className="font-heading text-base font-bold text-slate-900">What are you working on?</h2></div>
        </div>
      </div>
      <div className="grid lg:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-2 p-5 sm:p-7">
          {goals.map((goal) => {
            const Icon = goal.icon;
            const active = selected.includes(goal.id);
            return (
              <button
                key={goal.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleGoal(goal.id)}
                className={"flex w-full items-center gap-3 rounded-lg border p-3.5 text-left transition sm:p-4 " + (active ? "border-primary/30 bg-blue-50/70" : "border-slate-100 bg-white hover:border-blue-100 hover:bg-slate-50")}
              >
                <span className={"flex size-10 shrink-0 items-center justify-center rounded-md " + (active ? "bg-primary text-white" : "bg-slate-100 text-slate-500")}><Icon size={18} /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{goal.label}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{goal.detail}</span></span>
                <span className={"flex size-5 shrink-0 items-center justify-center rounded-full border " + (active ? "border-primary bg-primary text-white" : "border-slate-300 bg-white")}>{active && <Check size={12} strokeWidth={3} />}</span>
              </button>
            );
          })}
        </div>
        <aside className="flex flex-col border-t border-border bg-slate-950 p-5 text-white sm:p-7 lg:border-l lg:border-t-0">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-300">Your starting brief</p>
          <h3 className="mt-2 font-heading text-xl font-bold">{selected.length === 0 ? "Choose a goal to begin" : selected.length === 1 ? "A focused first step" : "A connected project scope"}</h3>
          <p className="mt-2 text-xs leading-5 text-slate-400">{selected.length === 0 ? "Select one or more areas and we’ll show what to think about next." : selected.length + " area" + (selected.length === 1 ? "" : "s") + " selected. Use this outline to start a useful conversation."}</p>
          <div className="mt-5 flex-1 space-y-3">
            {selectedGoals.length === 0 ? (
              <div className="rounded-lg border border-dashed border-white/15 p-4 text-xs leading-5 text-slate-400">Your selected priorities will appear here.</div>
            ) : selectedGoals.map((goal) => (
              <div key={goal.id} className="flex items-start gap-2 rounded-md bg-white/[.06] p-3 text-xs leading-5 text-slate-200"><Check size={14} className="mt-0.5 shrink-0 text-emerald-300" />{goal.label}</div>
            ))}
          </div>
          {selected.length > 0 ? (
            <Link href="/project-request" className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-50">
              Continue to project request <ArrowRight size={16} />
            </Link>
          ) : (
            <span className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 px-5 py-3 text-sm font-bold text-slate-500" aria-disabled="true">
              Continue to project request <ArrowRight size={16} />
            </span>
          )}
          <p className="mt-3 text-[10px] leading-4 text-slate-500">A planning aid only; final scope is agreed with your team.</p>
        </aside>
      </div>
    </div>
  );
}
