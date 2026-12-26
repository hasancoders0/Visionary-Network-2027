import { publicMetadata } from "@/lib/seo/public-seo";
import { PublicContentHero } from "@/components/public/public-content-pages";
import { CollectionSkeleton, PublishedTeamProfiles } from "@/components/public/cms-public-content";

export async function generateMetadata() { return publicMetadata({ path: "/team", title: "Team", description: "Meet the publicly listed Visionary Network team members." }); }

export default function TeamPage() {
  return <main><PublicContentHero eyebrow="Our team" title="Meet the people behind the work." description="Get to know the team members who have chosen to share a public profile." /><Suspense fallback={<section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:px-10"><CollectionSkeleton count={3} /></section>}><PublishedTeamProfiles /></Suspense></main>;
}
import { Suspense } from "react";
