import { demoAccounts } from "@/features/authentication/demo-accounts";

export type ClientInvitationStatus = "Invitation pending" | "Accepted" | "Cancelled";
export type ClientRegistrationStatus = "Registered" | "Invitation pending" | "Not registered";

export type ClientDirectoryRecord = {
  id: string;
  fullName: string;
  email: string;
  registrationStatus: ClientRegistrationStatus;
};

export type ClientInvitationRecord = {
  id: string;
  fullName: string;
  email: string;
  status: ClientInvitationStatus;
  createdAt: string;
};

const CLIENT_INVITATIONS_STORAGE_KEY = "visionary-client-invitations-preview";
const CLIENT_DIRECTORY_STORAGE_KEY = "visionary-client-directory-preview";

function readSavedClients(): ClientDirectoryRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CLIENT_DIRECTORY_STORAGE_KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed as ClientDirectoryRecord[] : [];
  } catch {
    return [];
  }
}

export function loadClientDirectory(): ClientDirectoryRecord[] {
  const clients = new Map<string, ClientDirectoryRecord>();
  const priority: Record<ClientRegistrationStatus, number> = { "Not registered": 1, "Invitation pending": 2, Registered: 3 };
  const add = (client: ClientDirectoryRecord) => {
    const key = client.email.trim().toLowerCase();
    const existing = clients.get(key);
    if (!existing || priority[client.registrationStatus] > priority[existing.registrationStatus]) clients.set(key, { ...client, email: key });
  };

  readSavedClients().forEach(add);
  loadClientInvitations().filter((invitation) => invitation.status !== "Cancelled").forEach((invitation) => add({
    id: invitation.id,
    fullName: invitation.fullName,
    email: invitation.email,
    registrationStatus: invitation.status === "Accepted" ? "Registered" : "Invitation pending",
  }));
  demoAccounts.filter((account) => account.role === "client").forEach((account) => add({
    id: `demo-client-${account.email.toLowerCase()}`,
    fullName: account.name,
    email: account.email,
    registrationStatus: "Registered",
  }));

  return Array.from(clients.values()).sort((left, right) => left.fullName.localeCompare(right.fullName));
}

export function addUnregisteredClient(fullName: string, email: string): ClientDirectoryRecord {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = loadClientDirectory().find((client) => client.email === normalizedEmail);
  if (existing) return existing;
  const client: ClientDirectoryRecord = {
    id: `client-${crypto.randomUUID()}`,
    fullName: fullName.trim(),
    email: normalizedEmail,
    registrationStatus: "Not registered",
  };
  const savedClients = readSavedClients();
  try {
    window.localStorage.setItem(CLIENT_DIRECTORY_STORAGE_KEY, JSON.stringify([...savedClients, client]));
  } catch {
    // The browser preview remains usable when local storage is unavailable.
  }
  return client;
}

export function loadClientInvitations(): ClientInvitationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(CLIENT_INVITATIONS_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as unknown;
    return Array.isArray(parsed) ? parsed as ClientInvitationRecord[] : [];
  } catch {
    return [];
  }
}

export function saveClientInvitations(invitations: ClientInvitationRecord[]) {
  try {
    window.localStorage.setItem(CLIENT_INVITATIONS_STORAGE_KEY, JSON.stringify(invitations));
  } catch {
    // The browser preview remains usable if local storage is unavailable.
  }
}
