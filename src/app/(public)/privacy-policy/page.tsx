import { EditorialPage, PolicyDraftNotice } from "@/components/shared/public-content-pages";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPolicyPage() {
  return <EditorialPage
    eyebrow="Policies"
    title="Privacy Policy"
    description="How information is handled when you browse this website or contact Visionary Network."
    updatedAt="November 30, 2026"
    sections={[
      { title: "Information you provide", paragraphs: ["A project enquiry may ask for your name, work email, organization or website, service interest, timeframe, budget range, project brief, and an optional attachment."] },
      { title: "Current project-request form", paragraphs: ["In this project preview, the project-request form only displays a local confirmation. It is not connected to a service that sends or stores your form information. The attachment control is also a visual preview and does not upload files.", "Before the form is connected to a live service, this notice must be updated to explain the actual data flow, storage, recipients, and retention period."] },
      { title: "How information may be used", bullets: ["To understand and respond to a project enquiry when a live request workflow is enabled.", "To provide access to a client workspace and deliver contracted services when those systems are connected.", "To protect the website and services from misuse and maintain their operation."] },
      { title: "Sharing and service providers", paragraphs: ["Any live sharing with hosting, email, analytics, payment, or other service providers should be described here before the relevant feature is enabled. We will not claim that a provider receives information unless that integration is actually in use."] },
      { title: "Retention, security, and your choices", paragraphs: ["Retention periods, security controls, and available privacy requests depend on the final live systems and the requirements that apply to the business. Add the responsible legal entity and a working privacy contact before publication."] },
      { title: "Updates", paragraphs: ["This notice should be reviewed whenever the website begins collecting information, adds analytics or advertising tools, or connects a new client workflow."] },
    ]}
  ><PolicyDraftNotice /></EditorialPage>;
}
