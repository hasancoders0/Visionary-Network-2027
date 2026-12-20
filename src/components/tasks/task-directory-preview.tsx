import Link from "next/link";
import { CalendarDays, CheckSquare2, Clock3, FolderKanban, Pencil, UserRound } from "lucide-react";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { sanitizeRichHtml } from "@/components/cms/rich-content-editor";

function Detail({ label, value, icon: Icon }: { label: string; value?: string; icon?: typeof Clock3 }) {
  if (!value) return null;
  return <div className="min-w-0">
    <p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p>
    <p className="mt-1.5 flex min-w-0 items-center gap-2 break-words text-sm font-semibold text-slate-800">{Icon && <Icon size={14} className="shrink-0 text-slate-400" />}{value}</p>
  </div>;
}

export function TaskDirectoryPreview({ task, canEdit = false, editHref }: { task?: WorkspaceRecord; canEdit?: boolean; editHref?: string }) {
  if (!task) return <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select a task to preview its details.</div>;

  const { data } = task;
  const taskType = data.taskScope || (data.project ? "Project-based" : "Individual");
  let labels: string[] = [];
  try {
    const parsed = JSON.parse(data.labels ?? "[]") as unknown;
    if (Array.isArray(parsed)) labels = parsed.filter((label): label is string => typeof label === "string");
  } catch {
    labels = [];
  }
  return <div className="space-y-6">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><CheckSquare2 size={18} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h2 className="min-w-0 break-words font-heading text-lg font-bold leading-6 text-slate-950">{task.title}</h2>
          {canEdit && editHref && <Link href={editHref} aria-label={`Edit task: ${task.title}`} title="Edit task" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Pencil size={14} /></Link>}
        </div>
        <span className="mt-2 inline-flex max-w-full whitespace-normal rounded-md bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold leading-4 text-primary">{task.status}</span>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-y-4">
      <Detail label="Task type" value={taskType} />
      <Detail label="Priority" value={data.priority} />
      <Detail label="Project" value={data.project} icon={FolderKanban} />
      <Detail label="Assigned to" value={data.assigneeName || data.assigneeEmail} icon={UserRound} />
      <Detail label="Created at" value={new Date(task.createdAt).toLocaleString()} icon={CalendarDays} />
    </div>

    {labels.length > 0 && <div className="border-t border-slate-200 pt-5"><h3 className="text-sm font-bold text-slate-900">Labels</h3><div className="mt-3 flex flex-wrap gap-2">{labels.map((label) => <span key={label} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{label}</span>)}</div></div>}

    {data.description && <div className="border-t border-slate-200 pt-5">
      <h3 className="text-sm font-bold text-slate-900">Task details</h3>
      <div className="prose prose-sm mt-3 max-w-none break-words text-slate-700" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(data.description) }} />
    </div>}
  </div>;
}
