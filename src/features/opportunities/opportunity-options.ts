import type { ClientDirectoryRecord } from "@/features/clients/client-preview-store";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import type { OpportunityContact, OpportunityFollowUpSlot } from "@/features/opportunities/opportunity-types";

export const opportunityStages = ["Discovery", "Proposal Sent", "Negotiation", "Closed Won", "Closed Lost"] as const;

export function buildOpportunityContacts(leads: WorkspaceRecord[], clients: ClientDirectoryRecord[]): OpportunityContact[] {
  const contacts = new Map<string, OpportunityContact>();

  leads.forEach((lead) => {
    const email = (lead.data.email ?? "").trim().toLowerCase();
    const key = email || `lead:${lead.id}`;
    contacts.set(key, {
      id: `lead:${lead.id}`,
      type: "Lead",
      sourceId: lead.id,
      leadId: lead.id,
      name: lead.data.name || lead.title,
      company: lead.data.company ?? "",
      email,
      phone: lead.data.phone ?? "",
    });
  });

  clients.forEach((client) => {
    const email = client.email.trim().toLowerCase();
    const previous = contacts.get(email);
    contacts.set(email, {
      id: `client:${client.id}`,
      type: "Client",
      sourceId: client.id,
      clientId: client.id,
      leadId: previous?.leadId,
      name: client.fullName,
      company: previous?.company ?? "",
      email,
      phone: previous?.phone ?? "",
      registrationStatus: client.registrationStatus,
    });
  });

  return Array.from(contacts.values()).sort((left, right) => left.name.localeCompare(right.name));
}

export function createEmptyFollowUpSchedule(): OpportunityFollowUpSlot[] {
  return Array.from({ length: 5 }, () => ({ active: false, date: "" }));
}
