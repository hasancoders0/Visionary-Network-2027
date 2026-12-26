import { WorkspaceRecordsPage } from "@/components/dashboard/workspace-records";
export const metadata = { title: "My Won Projects" };
export default function Page() { return <WorkspaceRecordsPage module="projects" projectScope="won" />; }
