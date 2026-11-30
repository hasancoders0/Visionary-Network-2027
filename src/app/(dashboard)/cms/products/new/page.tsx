import { CmsRecordEditorForm } from "@/components/shared/cms-record-editor-form";

export const metadata = { title: "Create Product" };

export default function NewRecordPage() {
  return <CmsRecordEditorForm kind="product" />;
}
