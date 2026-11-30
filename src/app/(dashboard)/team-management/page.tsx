import { TeamManagementPage } from "@/components/shared/team-management-page";

export const metadata = { title: "Team management" };

export default async function TeamManagementRoute({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  return <TeamManagementPage inviteId={invite} />;
}
