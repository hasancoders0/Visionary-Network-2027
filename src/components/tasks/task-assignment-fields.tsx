import type { DemoRole } from "@/features/authentication/demo-accounts";
import type { ClientDirectoryRecord } from "@/features/clients/client-preview-store";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import type { TeamMemberRecord } from "@/features/team/team-preview-store";
import { getTaskClients, getTaskEmployees } from "@/features/tasks/task-assignment-options";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";
const labelClass = "block text-xs font-semibold text-slate-700";

type Props = {
  project?: WorkspaceRecord;
  role: DemoRole;
  teamMembers: TeamMemberRecord[];
  clients: ClientDirectoryRecord[];
  assigneeType: string;
  assigneeEmail: string;
  sessionEmail: string;
  sessionName: string;
  onTypeChange: (type: string) => void;
  onAssigneeChange: (email: string) => void;
};

export function TaskAssignmentFields({ project, role, teamMembers, clients, assigneeType, assigneeEmail, sessionEmail, sessionName, onTypeChange, onAssigneeChange }: Props) {
  const employees = getTaskEmployees(project, teamMembers);
  const availableClients = getTaskClients(project, clients);
  const canAssignToClient = role === "admin";

  return <div className="contents">
    <label className={labelClass}>Assign to<select value={assigneeType} onChange={(event) => onTypeChange(event.target.value)} className={inputClass}>
      {role === "admin" && <option value="Myself">Myself</option>}
      {role !== "client" && <option value="Employee">Employee</option>}
      {canAssignToClient && <option value="Client">Client</option>}
      {role === "client" && <option value="Employee">Employee</option>}
    </select></label>
    {assigneeType === "Myself" ? <label className={labelClass}>Assigned to<input readOnly value={sessionName ? `${sessionName} · Admin` : sessionEmail} className={`${inputClass} bg-slate-50`}/><span className="mt-1.5 block text-[11px] font-normal text-slate-500">This task will be assigned to your account.</span></label> :
    <label className={labelClass}>{assigneeType === "Client" ? "Client" : "Employee"}<select required value={assigneeEmail} onChange={(event) => onAssigneeChange(event.target.value)} className={inputClass}>
      <option value="">{assigneeType === "Client" ? availableClients.length ? "Select a client" : project ? "No registered client on this project" : "No registered clients available" : employees.length ? project ? "Select a project employee" : "Select an employee" : project ? "No employees on this project" : "No active employees available"}</option>
      {assigneeType === "Client" ? availableClients.map((client) => <option key={client.id} value={client.email}>{client.fullName} · {client.email}</option>) : employees.map((employee) => <option key={employee.id} value={employee.email}>{employee.name} · {employee.title}</option>)}
    </select>
      {project && assigneeType === "Client" && !availableClients.length && <span className="mt-1.5 block text-[11px] font-normal text-slate-500">The project client needs a registered workspace account before they can receive tasks.</span>}
      {assigneeType !== "Client" && !project && <span className="mt-1.5 block text-[11px] font-normal text-slate-500">Individual tasks can be assigned to any active employee.</span>}
      {project && assigneeType !== "Client" && !employees.length && <span className="mt-1.5 block text-[11px] font-normal text-slate-500">Only active employees already assigned to this project are available.</span>}
    </label>}
  </div>;
}
