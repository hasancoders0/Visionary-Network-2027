import { notFound } from "next/navigation";
import { TeamMemberPreview } from "@/components/team/team-member-preview";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const metadata = { title: "Team member preview" };

export default async function TeamMemberPreviewPage({ params }: { params: Promise<{ memberId: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") notFound();
  const { memberId } = await params;
  return <TeamMemberPreview memberId={memberId} />;
}
