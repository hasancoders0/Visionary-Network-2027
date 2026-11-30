import { CmsRecordEditorForm } from "@/components/shared/cms-record-editor-form";

export const metadata = { title: "Add Tool Card" };

export default function NewRecordPage() {
  return <CmsRecordEditorForm kind="tool" />;
}
