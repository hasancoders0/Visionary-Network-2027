import { CmsRecordEditorForm } from "@/components/shared/cms-record-editor-form";

export const metadata = { title: "Create Service Area" };

export default function NewRecordPage() {
  return <CmsRecordEditorForm kind="service-area" />;
}
