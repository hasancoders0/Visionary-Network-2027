import { MapPin } from "lucide-react";
import { CollectionEmptyState, PublicContentHero } from "@/components/public/public-content-pages";
import { ClosingCallout } from "@/components/public/public-page";

export const metadata = { title: "Service Areas" };

export default function ServiceAreasPage() {
  return (
    <main>
      <PublicContentHero eyebrow="Local SEO service areas" title="Be easier to find where your customers are looking." description="We help businesses strengthen local search visibility with accurate business information, useful location content, and a clear connection between services and the places they serve." />
      <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["01", "Local presence", "Review how your business appears across key local search and directory listings."],
              ["02", "Useful location content", "Plan location pages around genuine customer questions and services available there."],
              ["03", "Clear next steps", "Make it easy for nearby visitors to understand your offer and contact your business."],
            ].map(([number, title, text]) => <article key={number} className="rounded-md border border-border bg-white p-5 shadow-sm"><span className="text-xs font-bold tracking-[.16em] text-primary">{number}</span><h2 className="mt-3 font-heading text-lg font-bold text-slate-950">{title}</h2><p className="mt-2 text-sm leading-6 text-foreground-muted">{text}</p></article>)}
          </div>
          <div className="mt-8"><CollectionEmptyState
            title="Service locations are being confirmed."
            description="We’ll publish locations only after confirming that the service is available there. Location details will be managed through the content system."
            icon={MapPin}
          /></div>
        </div>
      </section>
      <ClosingCallout title="Need help reaching a local audience?" description="Tell us where your customers are and what you want to improve. We’ll help plan a practical local SEO starting point." />
    </main>
  );
}
