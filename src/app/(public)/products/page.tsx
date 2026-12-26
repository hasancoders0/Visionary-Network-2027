import { publicMetadata } from "@/lib/seo/public-seo";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicContentHero } from "@/components/public/public-content-pages";
import { ClosingCallout } from "@/components/public/public-page";
import { CollectionSkeleton, PublishedProducts } from "@/components/public/cms-public-content";

export async function generateMetadata() { return publicMetadata({ path: "/products", title: "Digital products", description: "Explore digital products from Visionary Network." }); }

export default function ProductsPage() {
  return <main>
    <PublicContentHero eyebrow="Digital products" title="Digital resources made for a clear purpose." description="Browse digital products created by Visionary Network. Each listing includes the product details and, where available, a link to access it." />
    <Suspense fallback={<section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10"><CollectionSkeleton count={3} hideHeading /></section>}><PublishedProducts /></Suspense>
    <section className="border-y border-slate-200 bg-slate-50 px-5 py-10 sm:px-8 lg:px-10"><div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="max-w-2xl text-sm leading-6 text-slate-600">Product access is handled through the link shown on each listing. We don’t process payments on this website.</p><Link href="/contact" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-primary">Questions? Contact us <ArrowRight size={15}/></Link></div></section>
    <ClosingCallout title="Have a product idea?" description="Tell us what you’d like a digital resource to help you do." />
  </main>;
}
