import { publicMetadata } from "@/lib/seo/public-seo";
import { Suspense } from "react";
import { PublicContentHero } from "@/components/public/public-content-pages";
import { ClosingCallout } from "@/components/public/public-page";
import { CollectionSkeleton, PublishedServiceAreas } from "@/components/public/cms-public-content";

export async function generateMetadata() { return publicMetadata({ path: "/service-areas", title: "Service Areas", description: "Explore the locations where Visionary Network provides verified services." }); }

export default function ServiceAreasPage() {
  return (
    <main>
      <PublicContentHero eyebrow="Local SEO service areas" title="Be easier to find where your customers are looking." description="We help businesses strengthen local search visibility with accurate business information, useful location content, and a clear connection between services and the places they serve." />
      <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-5xl">
          <Suspense fallback={<CollectionSkeleton count={3} />}><PublishedServiceAreas /></Suspense>
        </div>
      </section>
      <ClosingCallout title="Need help reaching a local audience?" description="Tell us where your customers are and what you want to improve. We’ll help plan a practical local SEO starting point." />
    </main>
  );
}
