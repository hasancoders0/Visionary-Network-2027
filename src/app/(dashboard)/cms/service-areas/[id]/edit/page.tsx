import { CatalogEditorForm } from "@/components/cms/catalog-editor-form";
export const metadata = { title: "Edit Service Area" };
export default async function EditServiceAreaPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <CatalogEditorForm kind="service-areas" id={id}/>; }
