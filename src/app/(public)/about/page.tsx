import { publicMetadata } from "@/lib/seo/public-seo";
import Link from "next/link";
import { ArrowRight, Code2, Compass, Layers3, Search } from "lucide-react";
import { PublicContentHero, SimpleContactPanel } from "@/components/public/public-content-pages";

export async function generateMetadata() { return publicMetadata({ path: "/about", title: "About", description: "Learn about Visionary Network, our digital services, team and approach." }); }

const principles = [
  { icon: Compass, title: "Begin with the goal", text: "We first understand the business need, the people it affects, and what a useful result would look like." },
  { icon: Layers3, title: "Make the work clear", text: "We shape priorities, scope, and next steps into a plan that clients and the delivery team can follow." },
  { icon: Code2, title: "Build with care", text: "Websites and applications should be easy to use, work across devices, and support the way people do their work." },
  { icon: Search, title: "Improve with purpose", text: "Search and digital marketing work should connect to real audiences and useful business outcomes." },
];

export default function AboutPage() {
  return (
    <main>
      <PublicContentHero eyebrow="About Visionary Network" title="Thoughtful digital work, connected from the start." description="We bring web development, applications, SEO, local search, and digital marketing together around the goals each business wants to reach." />
      <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
            <div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">How we work</p><h2 className="mt-3 font-heading text-3xl font-extrabold leading-tight text-slate-950 sm:text-4xl">One connected team for your next digital step.</h2></div>
            <div className="space-y-4 text-base leading-7 text-foreground-muted"><p>Some businesses need a clearer website. Others need a custom application, better local visibility, or a more focused marketing plan. We help identify the right starting point and connect the work when it makes sense.</p><p>Our approach keeps decisions visible, the scope understandable, and the next action clear. Each engagement is shaped around the client’s goals and agreed project plan.</p></div>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {principles.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><span className="flex size-10 items-center justify-center rounded-md bg-blue-50 text-primary"><Icon size={19} /></span><h3 className="mt-4 font-heading text-lg font-bold text-slate-950">{title}</h3><p className="mt-2 text-sm leading-6 text-foreground-muted">{text}</p></article>)}
          </div>
          <div className="mt-10 flex flex-wrap gap-5"><Link href="/services" className="inline-flex items-center gap-2 text-sm font-bold text-primary">Explore our services<ArrowRight size={15} /></Link><Link href="/team" className="inline-flex items-center gap-2 text-sm font-bold text-primary">Meet the team<ArrowRight size={15} /></Link></div>
          <SimpleContactPanel />
        </div>
      </section>
    </main>
  );
}
