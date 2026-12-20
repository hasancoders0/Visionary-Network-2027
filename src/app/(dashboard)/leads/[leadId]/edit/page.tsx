import { LeadForm } from "@/components/leads/lead-form";

export const metadata = { title: "Edit Lead" };

export default async function EditLeadPage({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  return <LeadForm leadId={leadId} />;
}
