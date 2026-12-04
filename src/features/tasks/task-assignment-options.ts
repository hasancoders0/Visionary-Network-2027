import type { ClientDirectoryRecord } from "@/features/clients/client-preview-store";
import type { TeamMemberRecord } from "@/features/team/team-preview-store";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";

export function getTaskEmployees(project: WorkspaceRecord | undefined, teamMembers: TeamMemberRecord[]) {
  const assignedEmails = project ? (project.data.teamEmployeeEmails || project.data.teamEmails || "")
    .split(/[;,]/)
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean) : [];

  return teamMembers.filter((member) =>
    member.role === "Employee"
    && member.status === "Active"
    && !member.removedAt
    && (!project || assignedEmails.includes(member.email.trim().toLowerCase())),
  );
}

export function getTaskClients(project: WorkspaceRecord | undefined, clients: ClientDirectoryRecord[]) {
  const registeredClients = clients.filter((client) => client.registrationStatus === "Registered");
  if (!project) return registeredClients;
  if (!project.data.clientEmail) return [];
  const email = project.data.clientEmail.trim().toLowerCase();
  return registeredClients.filter((client) => client.email.trim().toLowerCase() === email);
}
