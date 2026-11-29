import { Users } from "lucide-react";
import { CollectionPage } from "@/components/shared/public-content-pages";

export const metadata = { title: "Team" };

export default function TeamPage() {
  return <CollectionPage
    eyebrow="Our team"
    title="Meet the people behind the work."
    description="Get to know the specialists who plan, build, and grow digital work with our clients."
    emptyTitle="Team profiles are being prepared."
    emptyDescription="Published team profiles will appear here when the team directory is connected. We’ll share verified roles and introductions so you know who is working with you."
    icon={Users}
    linkHref="/project-request"
    linkLabel="Talk with our team"
  />;
}
