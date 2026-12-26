"use client";

export function RecordStatusSelect({ value, options, label, onChange }: {
  value: string;
  options: string[];
  label: string;
  onChange: (value: string) => void;
}) {
  return <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}
    className="h-9 min-w-32 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10">
    {options.map((option) => <option key={option} value={option}>{option}</option>)}
  </select>;
}
