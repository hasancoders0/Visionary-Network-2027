import { BriefcaseBusiness } from "lucide-react";
import { CollectionPage } from "@/components/public/public-content-pages";

export const metadata = { title: "Case Studies" };

export default function CaseStudiesPage() {
  return <CollectionPage
    eyebrow="Selected work"
    title="Real challenges. Useful digital outcomes."
    description="Explore how we help businesses make progress through websites, applications, search, and digital marketing."
    emptyTitle="Case studies are on the way."
    emptyDescription="We’ll publish approved project stories here with the challenge, our approach, the work delivered, and outcomes the client has agreed to share."
    icon={BriefcaseBusiness}
    linkHref="/project-request"
    linkLabel="Discuss a project like yours"
  />;
}
