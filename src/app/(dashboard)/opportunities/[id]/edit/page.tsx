import { OpportunityForm } from "@/components/opportunities/opportunity-form";

export const metadata = { title: "Edit opportunity" };

export default async function EditOpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OpportunityForm key={id} id={id} mode="edit"/>;
}
