import { MyProfileEditor } from "@/components/dashboard/my-profile-editor";
import { MyClientProfile } from "@/components/clients/my-client-profile";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
export const metadata = { title: "My profile" };
export default async function ProfilePage() {
  const user = await getAuthenticatedUser();
  return user?.role === "CLIENT" ? <MyClientProfile/> : <MyProfileEditor/>;
}
