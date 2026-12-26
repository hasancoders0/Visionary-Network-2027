import { notFound } from "next/navigation";
import { ProductEditorForm } from "@/components/cms/product-editor-form";

export const metadata = { title: "Edit Product" };

export default async function EditProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  if (!productId) notFound();
  return <ProductEditorForm mode="edit" productId={productId} />;
}
