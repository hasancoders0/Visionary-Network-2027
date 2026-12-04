import { getMemberInitials } from "@/features/team/member-initials";

export function TaskAssigneeInitials({ names }: { names?: string }) {
  const members = (names ?? "").split(",").map((name) => name.trim()).filter(Boolean);
  if (!members.length) return <span className="text-slate-400">Unassigned</span>;

  return <span className="flex items-center -space-x-1.5" aria-label={`Assigned to ${members.join(", ")}`}>
    {members.map((name, index) => <span key={`${name}-${index}`} title={name} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-700 text-[8px] font-extrabold text-white">{getMemberInitials(name)}</span>)}
  </span>;
}
