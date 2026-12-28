import { notFound } from "next/navigation";
import { NewClientPage } from "@/components/clients/new-client-panel";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const metadata = { title: "New client" };

export default async function CreateClientRoute() {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") notFound();
  return <NewClientPage/>;
}
