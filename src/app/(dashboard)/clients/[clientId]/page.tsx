import { notFound } from "next/navigation";
import { ClientDetailPage } from "@/components/clients/client-detail-page";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const metadata = { title: "Client details" };

type ClientPageProps = { params: Promise<{ clientId: string }> };

export default async function ClientPage({ params }: ClientPageProps) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") notFound();
  const { clientId } = await params;
  return <ClientDetailPage clientId={clientId} />;
}
