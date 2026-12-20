import { notFound } from "next/navigation";
import { ClientAccountEditPage } from "@/components/clients/client-account-edit-page";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const metadata = { title: "Edit client" };

export default async function EditClientPage({ params }: { params: Promise<{ clientId: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") notFound();
  const { clientId } = await params;
  return <ClientAccountEditPage userId={clientId} />;
}
