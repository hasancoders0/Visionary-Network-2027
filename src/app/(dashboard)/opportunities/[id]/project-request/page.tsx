import { WonProjectRequest } from "@/components/opportunities/won-project-request";
export const metadata = { title: "Submit project request" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <WonProjectRequest id={(await params).id} />;
}
