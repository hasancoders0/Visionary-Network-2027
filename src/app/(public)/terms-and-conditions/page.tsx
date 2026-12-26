import { publicMetadata } from "@/lib/seo/public-seo";
import { EditorialPage, PolicyDraftNotice } from "@/components/public/public-content-pages";

export async function generateMetadata() { return publicMetadata({ path: "/terms-and-conditions", title: "Terms and Conditions", description: "Read the terms and conditions for using Visionary Network services." }); }

export default function TermsPage() {
  return <EditorialPage
    eyebrow="Policies"
    title="Terms and Conditions"
    description="The general terms for using the Visionary Network public website. Project work is defined separately in a written agreement."
    updatedAt="November 30, 2026"
    sections={[
      { title: "Using this website", paragraphs: ["You may use this website to learn about our services, read published resources, and contact us about a possible project. Please do not interfere with the site, attempt unauthorized access, or submit harmful or unlawful material."] },
      { title: "Project services", paragraphs: ["A website enquiry does not by itself begin a paid engagement. The services, deliverables, schedule, fees, payment milestones, responsibilities, and approval process for a project should be set out in a separate written proposal or agreement accepted by both parties."] },
      { title: "Website content", paragraphs: ["Unless a page states otherwise, website copy, visual designs, and brand materials are provided for information about Visionary Network. Do not reuse client materials, logos, or project details without permission."] },
      { title: "Third-party services", paragraphs: ["The website may refer to external platforms and tools. Those services are operated under their own terms. A logo or mention indicates a tool used in our work and does not necessarily mean a partnership or endorsement."] },
      { title: "Changes and availability", paragraphs: ["Website content and availability may change as services and information are updated. Any project-specific commitments remain subject to the applicable written agreement."] },
      { title: "Applicable terms", paragraphs: ["The legal business name, contact details, governing law, dispute process, and any required consumer terms must be completed to match the operating entity and the locations it serves."] },
    ]}
  ><PolicyDraftNotice /></EditorialPage>;
}
