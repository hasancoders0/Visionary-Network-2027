import { TeamMemberEditor } from "@/components/team/team-member-editor";

export const metadata = { title: "Edit team member" };

export default async function TeamMemberEditRoute({ params }: { params: Promise<{ memberId: string }> }) {
  const { memberId } = await params;
  return <TeamMemberEditor memberId={memberId} />;
}
