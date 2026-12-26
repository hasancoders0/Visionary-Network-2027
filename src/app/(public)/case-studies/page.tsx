import { publicMetadata } from "@/lib/seo/public-seo";
import { Suspense } from "react";
import { PublicContentHero } from "@/components/public/public-content-pages";
import { CollectionSkeleton, PublishedCaseStudies } from "@/components/public/cms-public-content";

export async function generateMetadata() { return publicMetadata({ path: "/case-studies", title: "Case Studies", description: "Explore approved client case studies and see our digital work." }); }

export default function CaseStudiesPage() {
  return <main>
    <PublicContentHero eyebrow="Selected work" title="Work shaped around real business needs." description="A look at project stories our clients have approved for public sharing, including the work delivered and the context behind it." />
    <Suspense fallback={<section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10"><CollectionSkeleton count={2} /></section>}><PublishedCaseStudies /></Suspense>
  </main>;
}
