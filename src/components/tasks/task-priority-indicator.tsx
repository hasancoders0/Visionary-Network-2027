import { ArrowDown, ArrowUp, Circle, TriangleAlert } from "lucide-react";

const priorityConfig = {
  Low: { icon: ArrowDown, color: "text-slate-400" },
  Normal: { icon: Circle, color: "text-blue-600" },
  High: { icon: ArrowUp, color: "text-amber-500" },
  Urgent: { icon: TriangleAlert, color: "text-rose-600" },
} as const;

export function TaskPriorityIndicator({ value }: { value?: string }) {
  const normalized = value?.trim().toLowerCase();
  const priority = normalized === "low" ? "Low" : normalized === "high" ? "High" : normalized === "urgent" ? "Urgent" : normalized === "normal" ? "Normal" : null;
  if (!priority) return <span className="text-slate-400">—</span>;
  const { icon: Icon, color } = priorityConfig[priority];
  return <span className={`inline-flex items-center gap-1.5 font-medium ${color}`}><Icon size={14} aria-hidden="true" /><span>{priority}</span></span>;
}
