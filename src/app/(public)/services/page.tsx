import {
  ArrowRight,
  BarChart3,
  Check,
  Code2,
  Globe2,
  MapPin,
  Search,
  Smartphone,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import { PublicPageHero, SectionHeading, ClosingCallout } from "@/components/shared/public-page";

export const metadata = { title: "Services" };

const services = [
  {
    icon: Code2,
    number: "01",
    title: "Custom web applications",
    description: "Purpose-built software for the workflows that make your business unique.",
    details: ["Product discovery and planning", "Responsive user interfaces", "Secure application workflows"],
    tone: "blue",
  },
  {
    icon: Globe2,
    number: "02",
    title: "Website design & development",
    description: "Fast, accessible websites that explain your offer and guide visitors to a clear next step.",
    details: ["Brand-led page design", "Mobile-first development", "Content and conversion structure"],
    tone: "green",
  },
  {
    icon: Search,
    number: "03",
    title: "Search engine optimization",
    description: "A practical search foundation that helps relevant audiences discover your business.",
    details: ["Technical and on-page review", "Search intent and content planning", "Measurement and ongoing improvements"],
    tone: "amber",
  },
  {
    icon: MapPin,
    number: "04",
    title: "Local SEO",
    description: "Help nearby customers understand your services, locations, and how to reach you.",
    details: ["Local presence review", "Location and service page planning", "Business information consistency"],
    tone: "violet",
  },
  {
    icon: BarChart3,
    number: "05",
    title: "Digital marketing",
    description: "Thoughtful campaigns and useful content built around your goals and audience.",
    details: ["Campaign planning", "Landing page and content support", "Performance review and next steps"],
    tone: "sky",
  },
];

const toneClasses: Record<string, string> = {
  blue: "bg-blue-50 text-blue-600",
  green: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  violet: "bg-violet-50 text-violet-600",
  sky: "bg-sky-50 text-sky-600",
};

function ServiceVisual() {
  return (
    <div className="relative rounded-md border border-white bg-white p-5 shadow-2xl shadow-blue-950/10 sm:p-6">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Service map</p><p className="mt-1 font-heading text-sm font-bold text-slate-900">Connected capabilities</p></div>
        <span className="flex size-10 items-center justify-center rounded-md bg-slate-950 text-white"><Workflow size={18} /></span>
      </div>
      <div className="relative mt-5 space-y-3">
        {[
          { icon: Globe2, label: "Website & application", color: "bg-blue-50 text-blue-600" },
          { icon: Search, label: "SEO & local visibility", color: "bg-emerald-50 text-emerald-600" },
          { icon: BarChart3, label: "Digital marketing", color: "bg-amber-50 text-amber-600" },
        ].map((item) => {
          const Icon = item.icon;
          return <div key={item.label} className="flex items-center gap-3 rounded-md border border-slate-100 bg-white p-3"><span className={"flex size-10 items-center justify-center rounded-md " + item.color}><Icon size={18} /></span><span className="flex-1 text-xs font-bold text-slate-700">{item.label}</span><Check size={15} className="text-success" /></div>;
        })}
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-lg bg-slate-950 p-4 text-white">
        <span className="flex size-9 items-center justify-center rounded-md bg-white/10 text-emerald-300"><Smartphone size={18} /></span>
        <span><span className="block text-xs font-bold">Designed to work together</span><span className="mt-1 block text-[10px] text-slate-400">One plan, connected delivery</span></span>
      </div>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <main>
      <PublicPageHero
        eyebrow="Our services"
        title="The right digital work for where you want to go."
        description="From a stronger website to a custom platform or a clearer growth plan, our services can work independently or as one connected engagement."
        visual={<ServiceVisual />}
      />

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="What we can help with" title="Practical expertise, shaped around your goals." description="Start with one priority. Add more when the next step is clear." />
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {services.map((service) => {
              const Icon = service.icon;
              return (
                <article key={service.number} className="group rounded-md border border-border bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5">
                  <div className="flex items-center justify-between"><span className="text-xs font-bold tracking-[.15em] text-slate-300">{service.number}</span><span className={"flex size-12 items-center justify-center rounded-md " + toneClasses[service.tone]}><Icon size={21} /></span></div>
                  <h2 className="mt-6 font-heading text-xl font-bold text-slate-900">{service.title}</h2>
                  <p className="mt-3 min-h-14 text-sm leading-6 text-foreground-muted">{service.description}</p>
                  <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
                    {service.details.map((detail) => <li key={detail} className="flex items-start gap-2 text-xs leading-5 text-slate-600"><Check size={14} className="mt-0.5 shrink-0 text-success" />{detail}</li>)}
                  </ul>
                  <Link href={`/project-request?type=service&item=${encodeURIComponent(service.title)}&slug=${service.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-primary">Discuss this service <ArrowRight size={15} className="transition group-hover:translate-x-1" /></Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-slate-950 px-5 py-16 text-white sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-300">A simple process</p>
            <h2 className="mt-3 font-heading text-3xl font-extrabold leading-tight sm:text-4xl">Clarity at every step.</h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">We keep the work visible, decisions documented, and the next action clear for everyone involved.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["01", "Discover", "Understand goals, users, and constraints."],
              ["02", "Define", "Agree scope, deliverables, and milestones."],
              ["03", "Deliver", "Build, review, and refine the work together."],
              ["04", "Support", "Plan improvements and ongoing care."],
            ].map(([number, title, description]) => (
              <div key={number} className="rounded-md border border-white/10 bg-white/[.04] p-5">
                <span className="text-xs font-bold tracking-[.16em] text-emerald-300">{number}</span>
                <h3 className="mt-3 font-heading text-base font-bold">{title}</h3>
                <p className="mt-2 text-xs leading-5 text-slate-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ClosingCallout title="Let’s find the right place to start." description="Share what you are working toward and we’ll help shape a practical first step." />
    </main>
  );
}
