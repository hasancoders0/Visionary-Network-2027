import { publicMetadata } from "@/lib/seo/public-seo";
import { EditorialPage, PolicyDraftNotice } from "@/components/public/public-content-pages";

export async function generateMetadata() { return publicMetadata({ path: "/payment-policy", title: "Payment Policy", description: "Read the Visionary Network payment policy." }); }

export default function PaymentPolicyPage() {
  return <EditorialPage
    eyebrow="Policies"
    title="Payment Policy"
    description="A clear starting point for project fees, invoices, changes, and cancellations. The accepted project agreement takes precedence for each engagement."
    updatedAt="November 30, 2026"
    sections={[
      { title: "Project pricing and scope", paragraphs: ["Fees and included work are described in the written proposal or agreement. Work outside the agreed scope may require a separate estimate and written approval before it begins."] },
      { title: "Invoices and due dates", paragraphs: ["Each invoice should state the amount, currency, payment method, and due date. Any deposit or milestone schedule is confirmed in the accepted project agreement. Please use the invoice details for the applicable payment instructions."] },
      { title: "Changes and additional work", paragraphs: ["If project requirements change, the parties should confirm the effect on scope, timing, and fees in writing before the additional work proceeds."] },
      { title: "Late or disputed invoices", paragraphs: ["If an invoice appears incorrect or payment may be delayed, contact the project team using the details in the agreement or invoice. Any pause, late fee, or other remedy must be stated in the applicable agreement and comply with the rules that apply."] },
      { title: "Cancellations and refunds", paragraphs: ["Cancellation terms, payment for work already completed, and any refund eligibility should be set out in the project agreement. No general refund amount or timeframe is promised by this draft policy."] },
      { title: "Questions", paragraphs: ["For a question about an active project invoice, use the contact route provided in your project documents or client workspace."] },
    ]}
  ><PolicyDraftNotice /></EditorialPage>;
}
