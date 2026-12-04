import { CmsRecordEditorForm } from "@/components/cms/cms-record-editor-form";

export const metadata = { title: "Create Service Area" };

export default function NewRecordPage() {
  return <CmsRecordEditorForm kind="service-area" />;
}
