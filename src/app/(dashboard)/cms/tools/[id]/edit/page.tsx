import { CatalogEditorForm } from "@/components/cms/catalog-editor-form";
export const metadata = { title: "Edit Tool" };
export default async function EditToolPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <CatalogEditorForm kind="tools" id={id}/>; }
