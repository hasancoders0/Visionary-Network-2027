import { OpportunityForm } from "@/components/opportunities/opportunity-form";

export const metadata = { title: "Opportunity details" };

export default async function OpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OpportunityForm key={id} id={id} mode="view"/>;
}
