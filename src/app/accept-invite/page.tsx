import { InviteRegistrationForm } from "@/components/authentication/invite-registration-form";

export const metadata = { title: "Accept invitation" };

export default async function AcceptInvitePage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  return <InviteRegistrationForm inviteId={invite} />;
}
