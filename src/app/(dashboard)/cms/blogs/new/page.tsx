import { CatalogEditorForm } from "@/components/cms/catalog-editor-form";

export const metadata = { title: "New Blog Post" };

export default function NewBlogPostPage() {
  return <CatalogEditorForm kind="blogs"/>;
}
