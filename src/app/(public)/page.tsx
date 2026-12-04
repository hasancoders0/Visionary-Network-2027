import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Code2,
  Globe2,
  Layers3,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { blogPosts } from "@/data/blog-posts";
import { ClosingCallout, SectionHeading } from "@/components/public/public-page";
import { PlatformShowcase } from "@/components/homepage/platform-showcase";
import { ScrollReveal } from "@/components/homepage/scroll-reveal";
import { HomepageScrollStory } from "@/components/homepage/homepage-scroll-story";
import { LiquidButton } from "@/components/ui/liquid-button";
import { ShimmerButton } from "@/components/ui/shimmer-button";

const services = [
  {
    icon: Code2,
    title: "Custom web applications",
    description: "Purpose-built apps shaped around your team, customers, and day-to-day work.",
    tone: "blue",
  },
  {
    icon: Globe2,
    title: "Website development",
    description: "Clear, responsive websites that make your offer easy to understand.",
    tone: "sky",
  },
  {
    icon: Search,
    title: "SEO",
    description: "A strong search foundation that helps the right people find your business.",
    tone: "green",
  },
  {
    icon: MapPin,
    title: "Local SEO",
    description: "Help nearby customers find your services and know how to reach you.",
    tone: "amber",
  },
  {
    icon: BarChart3,
    title: "Digital marketing",
    description: "Thoughtful campaigns that connect your message with your audience.",
    tone: "violet",
  },
];

const toneClasses: Record<string, string> = {
  blue: "bg-blue-50 text-blue-600",
  sky: "bg-sky-50 text-sky-600",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  violet: "bg-violet-50 text-violet-700",
};

const workExamples = [
  {
    icon: Globe2,
    label: "WEBSITE DEVELOPMENT",
    title: "A clearer first impression",
    description: "A focused website that explains what you offer and helps visitors take the next step.",
    tone: "blue",
    visual: "website",
  },
  {
    icon: Layers3,
    label: "CUSTOM WEB APPLICATION",
    title: "A smoother team workflow",
    description: "A connected application to organize information, tasks, and updates in one place.",
    tone: "green",
    visual: "application",
  },
  {
    icon: Search,
    label: "SEO & DIGITAL MARKETING",
    title: "A stronger path to discovery",
    description: "Useful search and campaign work that helps the right audience find your business.",
    tone: "amber",
    visual: "growth",
  },
];

function WorkExampleVisual({ visual }: { visual: string }) {
  if (visual === "website") {
    return (
      <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-blue-500" /><span className="size-2 rounded-full bg-slate-200" /><span className="size-2 rounded-full bg-slate-200" /><span className="ml-auto h-2 w-16 rounded bg-slate-100" /></div>
        <div className="mt-5 grid grid-cols-[1fr_.7fr] items-center gap-3">
          <div><div className="h-3 w-4/5 rounded bg-slate-800" /><div className="mt-2 h-2 w-full rounded bg-slate-100" /><div className="mt-1.5 h-2 w-3/4 rounded bg-slate-100" /><div className="mt-4 h-6 w-20 rounded bg-blue-600" /></div>
          <div className="h-20 rounded bg-gradient-to-br from-blue-100 to-emerald-100" />
        </div>
      </div>
    );
  }

  if (visual === "application") {
    return (
      <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between"><div className="h-2.5 w-24 rounded bg-slate-800" /><span className="size-7 rounded-md bg-emerald-50" /></div>
        <div className="mt-4 grid grid-cols-3 gap-2">{[1, 2, 3].map((item) => <div key={item} className="rounded border border-slate-100 p-2"><div className="h-1.5 w-3/4 rounded bg-slate-100" /><div className="mt-3 h-5 w-1/2 rounded bg-emerald-100" /></div>)}</div>
        <div className="mt-3 flex h-12 items-end gap-2 rounded bg-slate-50 px-3 pb-2">{["h-5", "h-8", "h-4", "h-9", "h-6", "h-10"].map((height, index) => <span key={index} className={"flex-1 rounded-t bg-gradient-to-t from-emerald-500 to-sky-400 " + height} />)}</div>
      </div>
    );
  }

  return (
    <div className="grid h-[124px] grid-cols-[1fr_.8fr] gap-3 rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col justify-center gap-2"><div className="h-2.5 w-4/5 rounded bg-slate-800" /><div className="h-2 w-full rounded bg-slate-100" /><div className="h-2 w-3/4 rounded bg-slate-100" /><div className="mt-1 h-5 w-16 rounded bg-amber-100" /></div>
      <div className="relative flex items-center justify-center rounded bg-slate-50"><div className="absolute inset-x-3 bottom-4 h-px bg-slate-200" /><div className="absolute inset-y-3 left-4 w-px bg-slate-200" /><span className="relative flex size-9 items-center justify-center rounded-full bg-amber-100 text-amber-700"><Search size={17} /></span></div>
    </div>
  );
}

export default function PublicHomePage() {
  const featuredPosts = blogPosts.slice(0, 2);

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-white via-[#F4F8FF] to-[#ECFBF6]">
        <div aria-hidden="true" className="home-grid pointer-events-none absolute inset-0 -z-10" />
        <div className="pointer-events-none absolute -left-48 top-10 -z-10 size-[34rem] rounded-full bg-blue-200/35 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 top-0 -z-10 size-[30rem] rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="pointer-events-none absolute right-[42%] top-20 -z-10 size-2 rounded-full bg-emerald-400/70 shadow-[0_0_0_8px_rgba(16,185,129,.08)]" />
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:px-10 lg:py-24">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-md border border-blue-100 bg-white/90 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[.14em] text-primary shadow-sm">
              <Sparkles size={14} className="text-success" aria-hidden="true" /> Digital services, made clear
            </p>
            <h1 className="mt-6 max-w-3xl font-heading text-[2.65rem] font-extrabold leading-[1.04] tracking-tight text-slate-950 sm:text-5xl lg:text-[4rem]">
              Websites, apps & digital growth <span className="bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500 bg-clip-text text-transparent">working together.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-foreground-muted sm:text-lg sm:leading-8">
              Custom web applications, website development, SEO, local SEO, and digital marketing—coordinated by one team.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ShimmerButton href="/project-request" size="lg" icon={<ArrowUpRight size={17} aria-hidden="true" />}>Tell us about your project</ShimmerButton>
              <LiquidButton href="/services" size="lg" icon={<ArrowRight size={17} aria-hidden="true" />}>Explore services</LiquidButton>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-slate-600">
              <span className="inline-flex items-center gap-2"><Check size={15} className="text-success" /> Clear milestones</span>
              <span className="inline-flex items-center gap-2"><Check size={15} className="text-success" /> One connected team</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-3 rounded-xl bg-gradient-to-br from-blue-200/60 via-white to-emerald-100/70 blur-xl" />
            <div className="relative rounded-lg border border-white bg-white/95 p-5 shadow-xl shadow-blue-950/10 transition duration-500 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-950/15 sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
                <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">One connected digital team</p><h2 className="mt-1 font-heading text-xl font-bold text-slate-900">From first idea to next step</h2></div>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><Layers3 size={20} /></span>
              </div>
              <div className="mt-4 space-y-2.5">
                {[
                  { icon: Globe2, title: "Websites & applications", detail: "Build your digital foundation", tone: "blue" },
                  { icon: Search, title: "SEO & local visibility", detail: "Help the right people find you", tone: "green" },
                  { icon: BarChart3, title: "Digital marketing", detail: "Reach and grow your audience", tone: "amber" },
                ].map((item) => {
                  const Icon = item.icon;
                  return <div key={item.title} className="group flex items-center gap-3 rounded-md border border-slate-100 bg-slate-50/70 p-3 transition duration-300 hover:-translate-y-0.5 hover:border-blue-100 hover:bg-white hover:shadow-md"><span className={"flex size-10 shrink-0 items-center justify-center rounded-md transition-transform duration-300 group-hover:scale-105 " + toneClasses[item.tone]}><Icon size={18} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{item.title}</span><span className="mt-0.5 block text-xs text-slate-500">{item.detail}</span></span><ArrowRight size={15} className="shrink-0 text-slate-400 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-primary" /></div>;
                })}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 rounded-md bg-slate-950 px-4 py-3 text-white"><span className="text-xs font-semibold">Start with the priority that matters most.</span><span className="whitespace-nowrap text-[10px] font-bold text-emerald-300">PLAN · BUILD · GROW</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-white px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <SectionHeading eyebrow="What we do" title="The right digital service for your next step." description="Start with one clear priority. Bring more services together when they support the same goal." />
            <Link href="/services" className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-primary hover:text-primary-hover">View all services <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {services.map((service) => {
              const Icon = service.icon;
              return (
                <Link key={service.title} href="/services" className="group rounded-md border border-border bg-[#FBFCFE] p-4 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:bg-white hover:shadow-lg hover:shadow-blue-950/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                  <span className={"flex size-10 items-center justify-center rounded-md transition duration-300 group-hover:scale-105 " + toneClasses[service.tone]}><Icon size={19} /></span>
                  <h3 className="mt-4 font-heading text-sm font-bold leading-5 text-slate-900 transition-colors group-hover:text-primary">{service.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-foreground-muted">{service.description}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary">Learn more <ArrowUpRight size={13} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <SectionHeading eyebrow="What this can look like" title="Useful digital work, built around your goals." description="A few examples of the websites, applications, and growth work our team can deliver." />
            <Link href="/project-request" className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-primary">Discuss your project <ArrowRight size={16} /></Link>
          </div>
          <ScrollReveal className="mt-8 grid gap-4 md:grid-cols-3" stagger={0.12}>
            {workExamples.map((example) => {
              const Icon = example.icon;
              return (
                <article key={example.title} data-scroll-reveal className="group overflow-hidden rounded-md border border-border bg-white transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/10">
                  <div className={"overflow-hidden p-4 sm:p-5 " + (example.tone === "green" ? "bg-emerald-50" : example.tone === "amber" ? "bg-amber-50" : "bg-blue-50")}>
                    <div className="transition-transform duration-500 ease-out group-hover:scale-[1.025]"><WorkExampleVisual visual={example.visual} /></div>
                  </div>
                  <div className="p-5">
                    <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.13em] text-primary"><Icon size={13} /> {example.label}</p>
                    <h3 className="mt-2 font-heading text-lg font-bold text-slate-900 transition-colors group-hover:text-primary">{example.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-foreground-muted">{example.description}</p>
                  </div>
                </article>
              );
            })}
          </ScrollReveal>
          <p className="mt-3 text-center text-[11px] text-slate-400">Illustrative project concepts, not client case studies.</p>
        </div>
      </section>

      <PlatformShowcase />

      <HomepageScrollStory />

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <SectionHeading eyebrow="From the journal" title="Ideas for better digital work." description="Practical notes on planning, building, and growing online." />
            <Link href="/blogs" className="inline-flex items-center gap-2 text-sm font-bold text-primary">Visit insights <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {featuredPosts.map((post) => (
              <Link key={post.slug} href={"/blogs/" + post.slug} className="group flex flex-col overflow-hidden rounded-md border border-border bg-white transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:flex-row">
                <div className={"relative flex min-h-36 items-center justify-center overflow-hidden p-5 sm:w-2/5 " + (post.theme === "green" ? "bg-gradient-to-br from-emerald-50 to-teal-100" : post.theme === "amber" ? "bg-gradient-to-br from-amber-50 to-orange-100" : "bg-gradient-to-br from-blue-50 to-sky-100")}>
                  <span className="absolute -right-8 -top-8 size-36 rounded-full border border-white/80" />
                  <span className="absolute -bottom-12 -left-8 size-32 rounded-full border border-white/80" />
                  <span className="relative flex size-14 items-center justify-center rounded-md bg-white text-primary shadow-sm transition-transform duration-300 group-hover:scale-105"><Globe2 size={24} /></span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[10px] font-bold uppercase tracking-[.14em] text-primary">{post.category} · {post.readingTime}</span>
                  <h3 className="mt-2 font-heading text-base font-bold leading-snug text-slate-900 group-hover:text-primary">{post.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-foreground-muted">{post.excerpt}</p>
                  <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-primary">Read article <ArrowRight size={14} /></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ClosingCallout title="Ready to move your next idea forward?" description="Tell us what you are working toward. We’ll help you find a clear place to start." />
    </main>
  );
}
