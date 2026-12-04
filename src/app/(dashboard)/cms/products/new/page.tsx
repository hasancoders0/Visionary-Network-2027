import { CmsRecordEditorForm } from "@/components/cms/cms-record-editor-form";

export const metadata = { title: "Create Product" };

export default function NewRecordPage() {
  return <CmsRecordEditorForm kind="product" />;
}
