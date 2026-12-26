import { CatalogEditorForm } from "@/components/cms/catalog-editor-form";
export const metadata = { title: "Edit Blog Post" };
export default async function EditBlogPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <CatalogEditorForm kind="blogs" id={id}/>; }
