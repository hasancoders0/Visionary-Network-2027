import { CatalogEditorForm } from "@/components/cms/catalog-editor-form";
export const metadata = { title: "Edit Case Study" };
export default async function EditCaseStudyPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <CatalogEditorForm kind="case-studies" id={id}/>; }
