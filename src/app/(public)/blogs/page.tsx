import { publicMetadata } from "@/lib/seo/public-seo";
import { Suspense } from "react";
import { PublicContentHero } from "@/components/public/public-content-pages";
import { ClosingCallout } from "@/components/public/public-page";
import { CollectionSkeleton, PublishedBlogPosts } from "@/components/public/cms-public-content";

export async function generateMetadata() { return publicMetadata({ path: "/blogs", title: "Insights", description: "Read practical articles and insights on websites, SEO and digital marketing." }); }

export default function BlogsPage() {
  return <main><PublicContentHero eyebrow="Insights" title="Notes on building better digital experiences." description="Practical articles from Visionary Network on websites, software, search, and digital work." /><Suspense fallback={<section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10"><CollectionSkeleton count={3}/></section>}><PublishedBlogPosts /></Suspense><ClosingCallout title="Have a question about your next step?" description="Tell us what you are working through and we’ll help you find a useful place to start." /></main>;
}
