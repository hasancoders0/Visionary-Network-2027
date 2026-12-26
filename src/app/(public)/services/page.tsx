import { PublicHeroIllustration } from "@/components/public/public-hero-illustration";
import { PublicContentHero } from "@/components/public/public-content-pages";
import { publicMetadata } from "@/lib/seo/public-seo";
import { Suspense } from "react";
import { ClosingCallout } from "@/components/public/public-page";
import { CollectionSkeleton, PublishedServices } from "@/components/public/cms-public-content";

export async function generateMetadata() { return publicMetadata({ path: "/services", title: "Services", description: "Explore website development, SEO and digital services from Visionary Network." }); }

export default function ServicesPage() {
  return <main>
    <PublicContentHero eyebrow="Our services" title="Make your next move with confidence." description="From a stronger website to a custom platform or a clearer growth plan, our services can work independently or as one connected engagement." visual={<PublicHeroIllustration kind="services" />}/>
    <Suspense fallback={<section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10"><CollectionSkeleton count={3}/></section>}><PublishedServices /></Suspense>
    <section id="how-we-work" className="scroll-mt-24 border-y border-slate-200 bg-[#f7fafc] px-5 py-14 sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.17em] text-primary">How we work</p><h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">A clear path from first conversation to delivery.</h2><p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">You’ll know what happens next, what we need from you, and when we’ll review progress.</p></div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["01", "Start with the goal", "Tell us what you want to improve, who it’s for, and what’s getting in the way."],
            ["02", "Agree on the scope", "We confirm the deliverables, priorities, and timeline before work begins."],
            ["03", "Build and review", "We share progress and review the work with you at agreed milestones."],
            ["04", "Complete and plan ahead", "We deliver the agreed work and discuss any useful next step together."],
          ].map(([number, title, description], index) => (
            <article key={number} className="group relative flex min-h-52 flex-col border border-slate-200 bg-white p-5 shadow-[0_8px_24px_-22px_rgba(15,23,42,.4)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/[.05] sm:p-6">
              <div className="flex items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center border border-blue-100 bg-blue-50 font-heading text-sm font-bold text-primary">{number}</span><span className="h-px flex-1 bg-slate-200" /><span className="size-2 shrink-0 rounded-full border border-blue-200 bg-white" /></div>
              <p className="mt-5 text-[9px] font-bold uppercase tracking-[.15em] text-slate-400">Step {number}</p>
              <h3 className="mt-1.5 font-heading text-base font-bold leading-6 text-slate-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              {index < 3 && <span aria-hidden="true" className="pointer-events-none absolute -right-2 top-9 z-10 hidden size-4 rotate-45 border-r border-t border-slate-200 bg-white lg:block" />}
            </article>
          ))}
        </div>
      </div>
    </section>
    <ClosingCallout title="Start with the work that matters most." description="Share your priorities and we’ll help you define a practical first step." />
  </main>;
}
