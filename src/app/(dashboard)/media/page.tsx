import { notFound } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { MediaLibrary } from "@/components/media/media-library";

export const metadata = { title: "Media library" };
export default async function MediaPage() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") notFound();
  return <div className="workspace-directory-layout"><MediaLibrary/></div>;
}
