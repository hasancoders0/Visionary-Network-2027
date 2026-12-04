import Link from "next/link";
import { ArrowRight, Blocks, Box, Code2, Layers3, Sparkles } from "lucide-react";
import { PublicPageHero, SectionHeading, ClosingCallout } from "@/components/public/public-page";

export const metadata = { title: "Products" };

const areas = [
  { icon: Blocks, title: "Workflow products", description: "Focused tools for organizing recurring business work.", number: "01", color: "bg-blue-50 text-blue-600" },
  { icon: Code2, title: "Web products", description: "Reusable digital experiences designed to solve a specific need.", number: "02", color: "bg-emerald-50 text-emerald-600" },
  { icon: Layers3, title: "SaaS concepts", description: "Scalable software ideas shaped around real user problems.", number: "03", color: "bg-violet-50 text-violet-600" },
];

function ProductVisual() {
  return (
    <div className="rounded-md border border-white bg-white p-5 shadow-2xl shadow-blue-950/10 sm:p-6">
      <div className="flex items-center justify-between">
        <span className="flex size-11 items-center justify-center rounded-md bg-blue-50 text-primary"><Box size={21} /></span>
        <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-emerald-700">Product studio</span>
      </div>
      <div className="mt-6 rounded-md bg-gradient-to-br from-slate-950 via-[#123B78] to-blue-700 p-5 text-white">
        <p className="text-[10px] font-bold uppercase tracking-[.2em] text-blue-200">Built with purpose</p>
        <h2 className="mt-2 max-w-xs font-heading text-2xl font-extrabold">Useful by design.</h2>
        <p className="mt-2 max-w-xs text-xs leading-5 text-blue-100/80">A good product begins with a problem worth solving.</p>
        <div className="mt-5 flex items-center gap-2">
          {[0, 1, 2, 3].map((item) => <span key={item} className={"h-1.5 flex-1 rounded-full " + (item < 3 ? "bg-emerald-300" : "bg-white/20")} />)}
        </div>
        <div className="mt-2 flex justify-between text-[9px] font-semibold text-blue-100/70"><span>Idea</span><span>Design</span><span>Build</span><span>Release</span></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-md border border-slate-100 bg-slate-50 p-4"><span className="flex size-9 items-center justify-center rounded-md bg-white text-primary shadow-sm"><Sparkles size={17} /></span><p className="mt-3 text-xs font-bold text-slate-800">Purpose-led</p><p className="mt-1 text-[10px] leading-4 text-slate-500">Start with a real need</p></div>
        <div className="rounded-md border border-slate-100 bg-slate-50 p-4"><span className="flex size-9 items-center justify-center rounded-md bg-white text-emerald-600 shadow-sm"><Layers3 size={17} /></span><p className="mt-3 text-xs font-bold text-slate-800">Built to evolve</p><p className="mt-1 text-[10px] leading-4 text-slate-500">Improve with each release</p></div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <main>
      <PublicPageHero
        eyebrow="Products"
        title="Small digital products. Thoughtful solutions."
        description="We explore useful digital products, themes, and software ideas that make everyday work a little simpler."
        visual={<ProductVisual />}
      />

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Product studio" title="Where useful ideas take shape." description="Our product work starts with a specific need, then grows through research, design, and careful development." />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {areas.map((area) => {
              const Icon = area.icon;
              return (
                <article key={area.number} className="rounded-md border border-border bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/5 sm:p-7">
                  <div className="flex items-center justify-between"><span className="text-xs font-bold tracking-[.15em] text-slate-300">{area.number}</span><span className={"flex size-12 items-center justify-center rounded-md " + area.color}><Icon size={21} /></span></div>
                  <h2 className="mt-7 font-heading text-xl font-bold text-slate-900">{area.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-foreground-muted">{area.description}</p>
                  <Link href={`/project-request?type=product&item=${encodeURIComponent(area.title)}&slug=${area.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">Discuss this product idea <ArrowRight size={15} /></Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8 lg:px-10 lg:pb-24">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-md border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-emerald-50 p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_.8fr] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Product catalog</p>
              <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-slate-950">New releases will appear here.</h2>
              <p className="mt-4 max-w-xl text-sm leading-6 text-foreground-muted">This catalog is ready for products managed from the content system. Product details and images can be published when they are available.</p>
            </div>
            <div className="rounded-md border border-white bg-white/90 p-5 shadow-sm">
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600"><Box size={20} /></span>
                <div><p className="text-sm font-bold text-slate-900">Have a product idea?</p><p className="mt-1 text-xs leading-5 text-slate-500">Tell us what would make your work easier. We can help shape the next step.</p><Link href="/project-request" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-primary">Share your idea <ArrowRight size={14} /></Link></div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <ClosingCallout title="Want to bring a digital product to life?" description="Share the problem you want to solve and we’ll help plan a practical first release." />
    </main>
  );
}
