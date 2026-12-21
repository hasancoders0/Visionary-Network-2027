import { notFound } from "next/navigation";
import { ServiceOfferEditorForm } from "@/components/cms/service-offer-editor-form";

export const metadata = { title: "Edit Service" };

export default async function EditServicePage({ params }: { params: Promise<{ serviceId: string }> }) {
  const { serviceId } = await params;
  if (!serviceId) notFound();
  return <ServiceOfferEditorForm mode="edit" serviceId={serviceId} />;
}
