import { InviteRegistrationForm } from "@/components/authentication/invite-registration-form";

export const metadata = { title: "Accept invitation" };

export default async function AcceptInvitePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <InviteRegistrationForm token={token} />;
}
