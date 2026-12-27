"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { TaskPageSkeleton } from "@/components/tasks/task-page-skeleton";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, ChevronDown, Circle, CircleDashed, Copy, FolderKanban, MessageSquare, Pencil, Plus, Tag, TriangleAlert, UserRound } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { ProjectDetailsPanel } from "@/components/projects/project-details-panel";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { taskStatusOptions } from "@/components/tasks/task-status-indicator";

const labels = ["Accessibility", "Bugs", "Documentation", "Duplicate", "Enhancement", "Help wanted", "Invalid", "Question", "wontfix"];
const priorities = ["Low", "Normal", "High", "Urgent"] as const;
const priorityIcons = { Low: ArrowDown, Normal: Circle, High: ArrowUp, Urgent: TriangleAlert };
const labelColors: Record<string, string> = { Accessibility: "bg-violet-500", Bugs: "bg-rose-500", Documentation: "bg-slate-500", Duplicate: "bg-fuchsia-500", Enhancement: "bg-emerald-500", "Help wanted": "bg-amber-500", Invalid: "bg-red-500", Question: "bg-cyan-500", wontfix: "bg-gray-400" };
const priorityColors = { Low: "text-slate-400", Normal: "text-blue-600", High: "text-amber-500", Urgent: "text-rose-600" };
const fieldClass = "mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

type ProjectAssignee = { email: string; name: string };
type TaskComment = { id: string; body: string; createdAt: string; author: { id: string; name: string; email: string } };
type DuplicateCandidate = { id: string; title: string; projectTaskNumber: number | null; status: string };
type TaskDraft = { title: string; description: string; priority: (typeof priorities)[number]; labels: string[]; status: string; duplicateOfTaskId: string; assigneeEmails: string[] };

export function TaskCreateForm({ taskId }: { taskId?: string } = {}) {
  const router = useRouter();
  const dropdownToolbarRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  const [projectId, setProjectId] = useState("");
  const [project, setProject] = useState<WorkspaceRecord | null>(null);
  const [duplicateCandidates, setDuplicateCandidates] = useState<DuplicateCandidate[]>([]);
  const [selectedDuplicate, setSelectedDuplicate] = useState<DuplicateCandidate | null>(null);
  const [assignees, setAssignees] = useState<ProjectAssignee[]>([]);
  const [assigneeEmails, setAssigneeEmails] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<(typeof priorities)[number]>("Normal");
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [createMore, setCreateMore] = useState(false);
  const [createdNotice, setCreatedNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [taskStatus, setTaskStatus] = useState("Backlog");
  const [duplicateOfTaskId, setDuplicateOfTaskId] = useState("");
  const [duplicateSearch, setDuplicateSearch] = useState("");
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentSaving, setCommentSaving] = useState(false);
  const [editing, setEditing] = useState(!taskId);
  const [canEditTask, setCanEditTask] = useState(false);
  const savedDraft = useRef<TaskDraft | null>(null);

  useEffect(() => {
    const activeSession = getPreviewSession();
    const requestedProjectId = new URLSearchParams(window.location.search).get("projectId") ?? "";
    const request = !taskId && !requestedProjectId
      ? Promise.reject(new Error("Open task creation from a project to add the task to its workspace."))
      : Promise.all([
      dashboardFetch("/api/workspace-records/projects", { cache: "no-store" }),
      taskId ? dashboardFetch("/api/workspace-records/tasks", { cache: "no-store" }) : Promise.resolve(null),
    ]);
    void request
      .then(async ([projectResponse, taskResponse]) => {
        setSession(activeSession);
        const projectResult = await projectResponse.json() as { records?: WorkspaceRecord[]; error?: string };
        if (!projectResponse.ok) throw new Error(projectResult.error ?? "Could not load the project.");
        let taskToEdit: WorkspaceRecord | undefined;
        if (taskId) {
          if (!taskResponse) throw new Error("Could not load this task.");
          const taskResult = await taskResponse.json() as { records?: WorkspaceRecord[]; error?: string };
          if (!taskResponse.ok) throw new Error(taskResult.error ?? "Could not load this task.");
          taskToEdit = taskResult.records?.find((record) => record.id === taskId);
          if (!taskToEdit) throw new Error("This task could not be found or you do not have access to it.");
        }
        const selectedProjectId = taskToEdit?.data.projectId || requestedProjectId;
        if (!selectedProjectId) throw new Error("This task is not connected to a project.");
        setProjectId(selectedProjectId);
        const selected = projectResult.records?.find((record) => record.id === selectedProjectId);
        if (!selected) throw new Error("This project is unavailable for your account.");
        const emails = (selected.data.teamEmployeeEmails ?? "").split(/[;,]/).map((email) => email.trim()).filter(Boolean);
        const names = (selected.data.teamMemberNames ?? "").split(",").map((name) => name.trim());
        const projectAssignees = emails.map((email, index) => ({ email, name: names[index] || email }));
        let selectedEmails = activeSession.role === "employee" || activeSession.role === "salesperson"
          ? projectAssignees.filter((person) => person.email.toLowerCase() === activeSession.email.toLowerCase()).map((person) => person.email)
          : projectAssignees.map((person) => person.email);
        if (taskToEdit) {
          const assignedEmails = (taskToEdit.data.assigneeEmail ?? "").split(/[;,]/).map((email) => email.trim()).filter(Boolean);
          const taskAssigneeEmails = assignedEmails.filter((email) => emails.some((memberEmail) => memberEmail.toLowerCase() === email.toLowerCase()));
          const editable = activeSession.role === "admin"
            || ((activeSession.role === "employee" || activeSession.role === "salesperson") && assignedEmails.some((email) => email.toLowerCase() === activeSession.email.toLowerCase()))
            || (activeSession.role === "client" && taskToEdit.data.createdByEmail?.toLowerCase() === activeSession.email.toLowerCase());
          setCanEditTask(editable);
          setTitle(taskToEdit.title);
          setDescription(taskToEdit.data.description ?? "");
          setPriority(priorities.find((item) => item.toLowerCase() === taskToEdit.data.priority?.toLowerCase()) ?? "Normal");
          const loadedStatus = taskToEdit.data.status || taskToEdit.status || "Backlog";
          setTaskStatus(loadedStatus);
          setDuplicateOfTaskId(taskToEdit.data.duplicateOfTaskId ?? "");
          let loadedLabels: string[] = [];
          try {
            const parsedLabels = JSON.parse(taskToEdit.data.labels ?? "[]") as unknown;
            loadedLabels = Array.isArray(parsedLabels) ? parsedLabels.filter((label): label is string => typeof label === "string" && labels.includes(label)) : [];
            setSelectedLabels(loadedLabels);
          } catch { setSelectedLabels([]); }
          selectedEmails = taskAssigneeEmails;
          savedDraft.current = {
            title: taskToEdit.title, description: taskToEdit.data.description ?? "",
            priority: priorities.find((item) => item.toLowerCase() === taskToEdit?.data.priority?.toLowerCase()) ?? "Normal",
            labels: loadedLabels, status: loadedStatus, duplicateOfTaskId: taskToEdit.data.duplicateOfTaskId ?? "", assigneeEmails: selectedEmails,
          };
        }
        setProject(selected);
        setAssignees(projectAssignees);
        setAssigneeEmails(selectedEmails);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load the project."))
      .finally(() => setLoading(false));
  }, [taskId]);

  useEffect(() => {
    function closeDropdownsOutside(event: PointerEvent) {
      const toolbar = dropdownToolbarRef.current;
      if (!toolbar || !(event.target instanceof Node)) return;
      toolbar.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((dropdown) => {
        if (!dropdown.contains(event.target as Node)) dropdown.open = false;
      });
    }

    document.addEventListener("pointerdown", closeDropdownsOutside);
    return () => document.removeEventListener("pointerdown", closeDropdownsOutside);
  }, []);

  const assignedMemberOwnTask = session.role === "employee" || session.role === "salesperson";
  const canAssignMembers = session.role === "admin";
  const selectableAssignees = useMemo(() => assignedMemberOwnTask ? assignees.filter((person) => person.email.toLowerCase() === session.email.toLowerCase()) : assignees, [assignees, assignedMemberOwnTask, session.email]);

  useEffect(() => {
    if (!taskId || taskStatus !== "Duplicate") return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (duplicateSearch.trim()) params.set("q", duplicateSearch.trim());
      if (duplicateOfTaskId) params.set("selectedId", duplicateOfTaskId);
      void dashboardFetch(`/api/tasks/${encodeURIComponent(taskId)}/duplicates${params.size ? `?${params.toString()}` : ""}`, { cache: "no-store" })
        .then(async (response) => { const result = await response.json() as { tasks?: DuplicateCandidate[] }; if (response.ok) { const tasks = result.tasks ?? []; setDuplicateCandidates(tasks); setSelectedDuplicate(tasks.find((task) => task.id === duplicateOfTaskId) ?? null); } })
        .catch(() => setDuplicateCandidates([]));
    }, duplicateSearch ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [taskId, taskStatus, duplicateSearch, duplicateOfTaskId]);

  useEffect(() => {
    if (!taskId) return;
    void dashboardFetch(`/api/tasks/${encodeURIComponent(taskId)}/comments`, { cache: "no-store" })
      .then(async (response) => { const result = await response.json() as { comments?: TaskComment[] }; if (response.ok) setComments(result.comments ?? []); })
      .catch(() => {});
  }, [taskId]);

  function toggleAssignee(email: string) {
    if (!canAssignMembers) return;
    setAssigneeEmails((current) => current.includes(email) ? current.filter((item) => item !== email) : [...current, email]);
  }

  function toggleLabel(label: string) {
    setSelectedLabels((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label]);
  }

  function cancelEdit() {
    const draft = savedDraft.current;
    if (!draft) return;
    setTitle(draft.title);
    setDescription(draft.description);
    setPriority(draft.priority);
    setSelectedLabels(draft.labels);
    setTaskStatus(draft.status);
    setDuplicateOfTaskId(draft.duplicateOfTaskId);
    setAssigneeEmails(draft.assigneeEmails);
    setError("");
    setEditing(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!projectId || ((!taskId || canAssignMembers) && !assigneeEmails.length)) {
      setError(assignees.length ? "Choose a project team member to assign this task." : "Add an employee to this project before creating a task.");
      return;
    }
    if (taskId && taskStatus === "Duplicate" && !duplicateOfTaskId) {
      setError("Choose the task this issue duplicates.");
      return;
    }
    setSaving(true);
    try {
      const response = await dashboardFetch("/api/workspace-records/tasks", {
        method: taskId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(taskId ? { id: taskId, status: taskStatus, duplicateOfTaskId } : { projectId }), title, descriptionHtml: sanitizeRichHtml(description), assigneeEmails, priority, labels: selectedLabels }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not create the task.");
      if (taskId) {
        savedDraft.current = { title, description, priority, labels: selectedLabels, status: taskStatus, duplicateOfTaskId, assigneeEmails };
        setEditing(false);
      } else if (createMore) {
        setTitle("");
        setDescription("");
        setCreatedNotice("Task created. You can add another one to this project.");
        dropdownToolbarRef.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((dropdown) => { dropdown.open = false; });
        requestAnimationFrame(() => titleInputRef.current?.focus());
      } else {
        router.push(projectHref);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create the task.");
    } finally {
      setSaving(false);
    }
  }

  async function addComment() {
    if (!taskId || !commentDraft.trim()) return;
    setCommentSaving(true);
    try {
      const response = await dashboardFetch(`/api/tasks/${encodeURIComponent(taskId)}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: commentDraft }) });
      const result = await response.json() as { comment?: TaskComment; error?: string };
      if (!response.ok || !result.comment) throw new Error(result.error ?? "Could not add the comment.");
      setComments((current) => [...current, result.comment!]);
      setCommentDraft("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not add the comment."); }
    finally { setCommentSaving(false); }
  }

  if (loading) return <TaskPageSkeleton />;
  if (!project) return <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">{error || "This project is unavailable."}</div>;

  const { data } = project;
  const projectHref = `/projects/${encodeURIComponent(data.projectSlug || projectId)}`;
  const projectDescription = <>{data.clientId ? <Link href={`/clients/${encodeURIComponent(data.clientId)}`} className="font-medium text-primary underline-offset-4 hover:underline">{data.clientName}</Link> : data.clientName}{data.serviceType ? ` · ${data.serviceType}` : ""}</>;

  return <WorkspacePageLayout
    className="project-detail-layout"
    icon={<FolderKanban size={18} />}
    title={taskId ? title || "Task" : <><span className="mr-2 font-mono text-sm font-semibold text-slate-400">#{data.projectNumber || "—"}</span>{project.title}</>}
    description={taskId ? <Link href={projectHref} className="font-medium text-primary hover:underline">{project.title}</Link> : projectDescription}
    headerAction={taskId && !editing && canEditTask ? <button type="button" onClick={() => { setEditing(true); setError(""); }} className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"><Pencil size={15}/>Edit task</button> : <span className="inline-flex w-fit whitespace-nowrap rounded-md bg-blue-50 px-3 py-1.5 text-xs font-bold text-primary">{taskId ? taskStatus : project.status}</span>}
    leftPanelClassName="min-h-[520px]"
    rightPanelLabel="Project details"
    leftPanel={<form onSubmit={submit} className="space-y-6">
      {(!taskId || editing) ? <>
      <label className="block text-xs font-semibold text-slate-700">Title<input ref={titleInputRef} autoFocus required maxLength={180} value={title} onChange={(event) => { setTitle(event.target.value); setCreatedNotice(""); }} className={fieldClass} placeholder="Task title" /></label>

      <div><label className="block text-xs font-semibold text-slate-700">Details</label><div className="mt-2"><RichContentEditor value={description} onChange={setDescription} ariaLabel="Task details" placeholder="Describe the task and add any useful context." /></div></div>

      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-700">{error}</p>}
      {createdNotice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700">{createdNotice}</p>}
      <div ref={dropdownToolbarRef} className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
        {taskId && <details data-task-create-dropdown className="group relative">
          <summary aria-label="Change task status" className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 [&::-webkit-details-marker]:hidden">{(() => { const selected = taskStatusOptions.find((item) => item.label === taskStatus); const Icon = selected?.icon ?? CircleDashed; return <Icon size={15} className={selected?.color ?? "text-slate-500"} />; })()}{taskStatus}<ChevronDown size={13} className="text-slate-400" /></summary>
          <div className="absolute bottom-11 left-0 z-30 w-52 rounded-md border border-slate-200 bg-white p-2 shadow-lg">
            <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Set status</p>
            {taskStatusOptions.filter((item) => !item.closed).map((option) => { const Icon = option.icon; return <button key={option.label} type="button" onClick={() => { setTaskStatus(option.label); setDuplicateOfTaskId(""); }} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"><Icon size={14} className={option.color} /><span className="flex-1">{option.label}</span>{taskStatus === option.label && <Check size={13} className="text-primary" />}</button>; })}
            <p className="border-t border-slate-100 px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Close issue as</p>
            {taskStatusOptions.filter((item) => item.closed).map((option) => { const Icon = option.icon; return <button key={option.label} type="button" onClick={() => setTaskStatus(option.label)} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"><Icon size={14} className={option.color} /><span className="flex-1">{option.label}</span>{taskStatus === option.label && <Check size={13} className="text-primary" />}</button>; })}
          </div>
        </details>}
        <details data-task-create-dropdown className="group relative">
          <summary aria-label="Assign task" className={`flex h-9 list-none items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 [&::-webkit-details-marker]:hidden ${canAssignMembers ? "cursor-pointer transition hover:bg-slate-50" : "cursor-default"}`}><UserRound size={14} className="text-slate-500" />Assign{assigneeEmails.length > 0 && <span className="text-slate-400">{assigneeEmails.length}</span>}{canAssignMembers && <ChevronDown size={13} className="text-slate-400" />}</summary>
          <div className="absolute bottom-11 left-0 z-30 w-64 rounded-md border border-slate-200 bg-white p-2 shadow-lg">
            <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Project members</p>
            <div className="max-h-56 space-y-0.5 overflow-y-auto">{selectableAssignees.length ? selectableAssignees.map((person) => <label key={person.email} className={`flex items-center gap-2 rounded px-2 py-2 text-xs text-slate-700 ${canAssignMembers ? "cursor-pointer hover:bg-slate-50" : "cursor-default"}`}><input type="checkbox" checked={assigneeEmails.includes(person.email)} disabled={!canAssignMembers} onChange={() => toggleAssignee(person.email)} className="size-4 rounded border-slate-300 text-primary focus:ring-primary/20 disabled:opacity-70" /><span className="min-w-0 flex-1 truncate">{person.name}{assignedMemberOwnTask ? " · you" : ""}</span>{assigneeEmails.includes(person.email) && <Check size={13} className="text-primary" />}</label>) : <p className="px-2 py-2 text-xs text-slate-500">No project members available.</p>}</div>
            <p className="border-t border-slate-100 px-2 pt-2 text-[10px] leading-4 text-slate-500">{canAssignMembers ? taskId ? "Only admins can change task assignees" : "Choose the project members responsible for this task" : taskId ? "Only admins can change task assignees" : assignedMemberOwnTask ? "Assigned only to you" : session.role === "client" ? "All project members are assigned" : "Task assignment is managed by an admin"}</p>
          </div>
        </details>

        <details data-task-create-dropdown className="group relative">
          <summary aria-label="Choose labels" className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 [&::-webkit-details-marker]:hidden"><Tag size={14} className="text-slate-500" />Labels{selectedLabels.length > 0 && <span className="text-slate-400">{selectedLabels.length}</span>}<ChevronDown size={13} className="text-slate-400" /></summary>
          <div className="absolute bottom-11 left-0 z-30 w-60 rounded-md border border-slate-200 bg-white p-2 shadow-lg">
            <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Apply labels</p>
            <div className="max-h-60 space-y-0.5 overflow-y-auto">{labels.map((label) => <button key={label} type="button" aria-pressed={selectedLabels.includes(label)} onClick={() => toggleLabel(label)} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"><span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${labelColors[label]}`} /><span className="flex-1">{label}</span>{selectedLabels.includes(label) && <Check size={13} className="text-primary" />}</button>)}</div>
          </div>
        </details>

        <details data-task-create-dropdown className="group relative">
          <summary aria-label="Set priority" className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 [&::-webkit-details-marker]:hidden">{(() => { const Icon = priorityIcons[priority]; return <Icon size={14} className={priorityColors[priority]} />; })()}Priority: {priority}<ChevronDown size={13} className="text-slate-400" /></summary>
          <div className="absolute bottom-11 left-0 z-30 w-44 rounded-md border border-slate-200 bg-white p-2 shadow-lg">
            <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Set priority</p>
            {priorities.map((option) => { const Icon = priorityIcons[option]; return <button key={option} type="button" aria-pressed={priority === option} onClick={() => setPriority(option)} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"><Icon size={14} className={priorityColors[option]} /><span className="flex-1">{option}</span>{priority === option && <Check size={13} className="text-primary" />}</button>; })}
          </div>
        </details>

        <div className="ml-auto flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          {!taskId && <label className="mr-auto inline-flex cursor-pointer items-center gap-2 px-1 text-xs text-slate-600 sm:mr-2"><input type="checkbox" checked={createMore} onChange={(event) => setCreateMore(event.target.checked)} className="size-4 rounded border-slate-300 text-primary focus:ring-primary/20" />Create more</label>}
          <button type="button" onClick={() => taskId ? cancelEdit() : router.push(projectHref)} className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={saving || ((!taskId || canAssignMembers) && !assigneeEmails.length)} className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"><Plus size={15} />{saving ? taskId ? "Saving…" : "Creating…" : taskId ? "Save changes" : "Create task"}</button>
        </div>
      </div>
      {taskId && taskStatus === "Duplicate" && <section className="rounded-md border border-slate-200 p-4">
        <label className="block text-xs font-semibold text-slate-700">Duplicate of</label>
        <input value={duplicateSearch} onChange={(event) => setDuplicateSearch(event.target.value)} className={fieldClass} placeholder="Search this project’s tasks" />
        <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">{selectedDuplicate && selectedDuplicate.id === duplicateOfTaskId && <p className="mb-2 rounded-md bg-blue-50 px-3 py-2 text-xs text-primary">Selected: <span className="font-mono">#{selectedDuplicate.projectTaskNumber ?? "—"}</span> {selectedDuplicate.title}</p>}{duplicateCandidates.length ? duplicateCandidates.map((record) => <button key={record.id} type="button" onClick={() => { setDuplicateOfTaskId(record.id); setSelectedDuplicate(record); }} className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs ${duplicateOfTaskId === record.id ? "bg-blue-50 text-primary" : "text-slate-700 hover:bg-slate-50"}`}><Copy size={13} /><span className="font-mono text-slate-400">#{record.projectTaskNumber || "—"}</span><span className="flex-1 truncate">{record.title}</span>{duplicateOfTaskId === record.id && <Check size={14} />}</button>) : <p className="px-3 py-2 text-xs text-slate-500">No other tasks found in this project.</p>}</div>
      </section>}
      </> : <section className="space-y-5">
        <div><h2 className="text-xs font-semibold text-slate-500">Task details</h2>
          {description ? <div className="prose prose-sm mt-3 max-w-none break-words text-slate-700" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(description) }} /> : <p className="mt-2 text-sm text-slate-500">No task details added.</p>}
        </div>
        <dl className="grid gap-4 rounded-md border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
          {[
            ["Status", taskStatus],
            ["Priority", priority],
            ["Assigned to", assignees.filter((person) => assigneeEmails.includes(person.email)).map((person) => person.name).join(", ") || "Unassigned"],
            ["Labels", selectedLabels.join(", ") || "None"],
          ].map(([label, value]) => <div key={label}><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{value}</dd></div>)}
        </dl>
      </section>}
      {taskId && <section className="border-t border-slate-200 pt-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><MessageSquare size={16} className="text-slate-500" />Comments</h2>
        <div className="mt-3 space-y-3">{comments.map((comment) => <article key={comment.id} className="rounded-md border border-slate-200 bg-white px-3 py-2.5"><div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-slate-800">{comment.author.name || comment.author.email}</span><time className="text-[11px] text-slate-400">{new Date(comment.createdAt).toLocaleString()}</time></div><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{comment.body}</p></article>)}</div>
        <div className="mt-3 space-y-2"><textarea value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} rows={3} maxLength={5000} className="w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Add a comment…" /><div className="flex justify-end"><button type="button" onClick={() => void addComment()} disabled={commentSaving || !commentDraft.trim()} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white disabled:opacity-50"><MessageSquare size={14} />{commentSaving ? "Adding…" : "Comment"}</button></div></div>
      </section>}
    </form>}
    rightPanel={<ProjectDetailsPanel project={project} compactBrief />}
  />;
}
