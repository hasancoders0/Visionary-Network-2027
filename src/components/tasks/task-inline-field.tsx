"use client";

import { ChevronDown } from "lucide-react";
import { TaskStatusIndicator, taskStatusOptions } from "./task-status-indicator";
import { TaskPriorityIndicator } from "./task-priority-indicator";

export function TaskInlineField({ field, value, editable, saving, onChange }: {
  field: "status" | "priority";
  value: string;
  editable: boolean;
  saving: boolean;
  onChange: (value: string) => void;
}) {
  const indicator = field === "status" ? <TaskStatusIndicator value={value} /> : <TaskPriorityIndicator value={value} />;
  if (!editable) return indicator;
  const options = field === "status"
    ? taskStatusOptions.filter((option) => option.label !== "Duplicate" || value === "Duplicate").map((option) => option.label)
    : ["Low", "Normal", "High", "Urgent"];
  return <span className="group relative inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 transition hover:bg-slate-100 focus-within:ring-2 focus-within:ring-primary/30">
    {indicator}
    <ChevronDown size={12} aria-hidden="true" className="text-slate-400 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" />
    <select aria-label={`Change task ${field}`} title={`Change ${field}`} value={value} disabled={saving}
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => onChange(event.target.value)}
      className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait">
      {!options.includes(value) && <option value={value}>{value || "Select"}</option>}
      {options.map((option) => <option key={option} value={option} disabled={option === "Duplicate"}>{option}</option>)}
    </select>
  </span>;
}
