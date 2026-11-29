import type { LucideIcon } from "lucide-react";

type StatCardProps = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone?: "blue" | "green" | "amber" | "rose";
};

const tones = {
  blue: "bg-blue-50 text-blue-600",
  green: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
};

export function StatCard({ label, value, hint, icon: Icon, tone = "blue" }: StatCardProps) {
  return (
    <article className="rounded-md border border-border bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <p className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
        </div>
        <span className={"flex size-11 items-center justify-center rounded-md " + tones[tone]}>
          <Icon size={19} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">{hint}</p>
    </article>
  );
}
