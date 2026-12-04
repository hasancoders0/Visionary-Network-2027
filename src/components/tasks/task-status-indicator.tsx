import { Circle, CircleCheck, CircleDashed, CircleDot, CircleSlash, Copy, Eye, type LucideIcon } from "lucide-react";

export const taskStatusOptions: { label: string; icon: LucideIcon; color: string; closed?: boolean }[] = [
  { label: "Backlog", icon: CircleDashed, color: "text-slate-500" },
  { label: "Todo", icon: Circle, color: "text-emerald-600" },
  { label: "In Progress", icon: CircleDot, color: "text-blue-600" },
  { label: "In Review", icon: Eye, color: "text-violet-600" },
  { label: "Done", icon: CircleCheck, color: "text-emerald-600", closed: true },
  { label: "Not Planned", icon: CircleSlash, color: "text-slate-500", closed: true },
  { label: "Duplicate", icon: Copy, color: "text-slate-500", closed: true },
];

export function TaskStatusIndicator({ value }: { value: string }) {
  const status = taskStatusOptions.find((option) => option.label.toLowerCase() === value.trim().toLowerCase());
  if (!status) return <span className="whitespace-nowrap rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">{value}</span>;
  const Icon = status.icon;
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap font-medium ${status.color}`}><Icon size={14} aria-hidden="true" />{status.label}</span>;
}
