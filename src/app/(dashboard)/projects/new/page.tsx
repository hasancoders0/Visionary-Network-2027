import { ProjectForm } from "@/components/projects/project-form";
import { getSystemSettings } from "@/lib/system/settings";
import { systemDefaults } from "@/lib/system/shared";

export const metadata = { title: "New Project" };
export default async function NewProjectPage() {
  const settings = await getSystemSettings().catch(() => systemDefaults);
  return <ProjectForm defaultCurrency={settings.defaultCurrency}/>;
}
