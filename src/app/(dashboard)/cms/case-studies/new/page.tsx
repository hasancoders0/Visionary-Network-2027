import { CmsRecordEditorForm } from "@/components/shared/cms-record-editor-form";

export const metadata = { title: "Create Case Study" };

export default function NewRecordPage() {
  return <CmsRecordEditorForm kind="case-study" />;
}
