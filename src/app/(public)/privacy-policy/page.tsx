import { publicMetadata } from "@/lib/seo/public-seo";
import { EditorialPage, PolicyDraftNotice } from "@/components/public/public-content-pages";

export async function generateMetadata() { return publicMetadata({ path: "/privacy-policy", title: "Privacy Policy", description: "Read how Visionary Network handles your personal information." }); }

export default function PrivacyPolicyPage() {
  return <EditorialPage
    eyebrow="Policies"
    title="Privacy Policy"
    description="How information is handled when you browse this website or contact Visionary Network."
    updatedAt="November 30, 2026"
    sections={[
      { title: "Information you provide", paragraphs: ["A service or product enquiry may ask for your name, work email, organization or website, the service or product you are interested in, timeframe, budget range, project brief, preferred follow-up method, and a WhatsApp number if you choose WhatsApp."] },
      { title: "Current enquiry form", paragraphs: ["In this project preview, an enquiry is saved only in the local storage of the browser where it is submitted and can be reviewed from that same browser's dashboard. It is not sent to Visionary Network, a database, an email service, or WhatsApp. Do not submit real or sensitive personal information in this preview.", "Before this form is connected to a live service, this notice must be updated to explain the actual data flow, storage, recipients, messaging consent, and retention period."] },
      { title: "How information may be used", bullets: ["To understand and respond to a project enquiry when a live request workflow is enabled.", "To provide access to a client workspace and deliver contracted services when those systems are connected.", "To protect the website and services from misuse and maintain their operation."] },
      { title: "Sharing and service providers", paragraphs: ["Any live sharing with hosting, email, analytics, payment, or other service providers should be described here before the relevant feature is enabled. We will not claim that a provider receives information unless that integration is actually in use."] },
      { title: "Retention, security, and your choices", paragraphs: ["Retention periods, security controls, and available privacy requests depend on the final live systems and the requirements that apply to the business. Add the responsible legal entity and a working privacy contact before publication."] },
      { title: "Updates", paragraphs: ["This notice should be reviewed whenever the website begins collecting information, adds analytics or advertising tools, or connects a new client workflow."] },
    ]}
  ><PolicyDraftNotice /></EditorialPage>;
}
