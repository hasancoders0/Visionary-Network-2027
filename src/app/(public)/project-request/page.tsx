import { publicMetadata } from "@/lib/seo/public-seo";
import { PublicInquiryForm } from "@/components/project-requests/public-inquiry-form";
import { PublicContentHero } from "@/components/public/public-content-pages";
import { getInquiryPackage, isPackageKey } from "@/features/project-requests/inquiry-package";

export async function generateMetadata() { return publicMetadata({ path: "/project-request", title: "Service and product enquiry", description: "Tell us about your project and request a consultation." }); }

type RequestSearchParams = { type?: string; item?: string; slug?: string; package?: string };

export default async function ProjectRequestPage({ searchParams }: { searchParams: Promise<RequestSearchParams> }) {
  const params = await searchParams;
  const initialKind = params.type === "service" || params.type === "product" ? params.type : "other";
  const selectedPackage = initialKind === "service" && isPackageKey(params.package) ? await getInquiryPackage(params.slug ?? "", params.package) : null;

  return (
    <main>
      <PublicContentHero
        eyebrow="Start a project"
        title="Tell us what you’re planning."
        description="Tell us briefly what you need. Our team will review your enquiry and follow up using your preferred contact method."
      />
      <section id="request-form" className="bg-white">
        <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14 lg:px-10 lg:py-16">
          <PublicInquiryForm initialKind={initialKind} initialItem={selectedPackage?.serviceTitle ?? params.item ?? ""} initialSlug={params.slug ?? ""} selectedPackage={selectedPackage?.details} />
        </div>
      </section>
    </main>
  );
}
