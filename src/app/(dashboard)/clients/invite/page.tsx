import { ClientInvitationForm } from "@/components/clients/client-invitation-form";

export const metadata = { title: "Invite a client" };

export default async function ClientInvitationRoute({ searchParams }: { searchParams: Promise<{ name?: string; email?: string }> }) {
  const params = await searchParams;
  return <ClientInvitationForm initialName={params.name ?? ""} initialEmail={params.email ?? ""} />;
}
