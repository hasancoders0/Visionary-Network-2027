import { CmsRecordEditorForm } from "@/components/cms/cms-record-editor-form";

export const metadata = { title: "Add Tool Card" };

export default function NewRecordPage() {
  return <CmsRecordEditorForm kind="tool" />;
}
