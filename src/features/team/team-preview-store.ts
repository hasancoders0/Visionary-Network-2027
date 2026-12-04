import { demoAccounts } from "@/features/authentication/demo-accounts";

export type TeamRole = "Admin" | "Employee" | "Salesperson";
export type TeamMemberStatus = "Active" | "Invitation pending" | "On leave" | "Terminated";
export type FollowUpChannel = "email" | "whatsapp";
export type EmploymentType = "Full-time" | "Part-time" | "Contract" | "Internship";
export type TeamMemberSocialLinks = { linkedin?: string; facebook?: string; github?: string; portfolio?: string };

export type TeamMemberRecord = {
  id: string;
  name: string;
  title: string;
  email: string;
  personalEmail?: string;
  role: TeamRole;
  employmentType?: EmploymentType;
  canManageSite: boolean;
  publicProfile: boolean;
  profileComplete: boolean;
  status: TeamMemberStatus;
  removedAt?: string;
  statusBeforeRemoval?: TeamMemberStatus;
  skills?: string[];
  socialLinks?: TeamMemberSocialLinks;
  username?: string;
  image?: string;
  phone?: string;
  location?: string;
  bio?: string;
  website?: string;
  followUpChannel?: FollowUpChannel;
  whatsappLink?: string;
};

export const TEAM_MEMBERS_STORAGE_KEY = "visionary-team-preview";

export const initialTeamMembers: TeamMemberRecord[] = demoAccounts
  .filter((account) => account.role === "admin" || account.role === "employee" || account.role === "salesperson")
  .map((account) => ({
    id: `demo-${account.role}`,
    name: account.name,
    title: account.jobTitle,
    email: account.email,
    role: account.role === "admin" ? "Admin" : account.role === "employee" ? "Employee" : "Salesperson",
    employmentType: account.role === "admin" ? undefined : "Full-time",
    canManageSite: account.role === "admin",
    publicProfile: false,
    profileComplete: true,
    status: "Active",
  }));

export function loadTeamMembers(): TeamMemberRecord[] {
  if (typeof window === "undefined") return initialTeamMembers;
  try {
    const stored = window.localStorage.getItem(TEAM_MEMBERS_STORAGE_KEY);
    if (!stored) return initialTeamMembers;
    const parsed = JSON.parse(stored) as unknown;
    if (!Array.isArray(parsed)) return initialTeamMembers;
    return parsed as TeamMemberRecord[];
  } catch {
    return initialTeamMembers;
  }
}

export function saveTeamMembers(members: TeamMemberRecord[]) {
  try {
    window.localStorage.setItem(TEAM_MEMBERS_STORAGE_KEY, JSON.stringify(members));
  } catch {
    // The demo workspace keeps working in memory when browser storage is unavailable.
  }
}

export async function makeImagePersistent(value: string | null) {
  if (!value?.startsWith("blob:")) return value ?? undefined;
  const response = await fetch(value);
  const file = await response.blob();
  if (file.size > 1_000_000) throw new Error("Profile images must be 1 MB or smaller in this preview.");
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read image"));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}
