import { publicMetadata } from "@/lib/seo/public-seo";
export async function generateMetadata() { return publicMetadata({ path: "/", home: true }); }
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Code2,
  Globe2,
  Layers3,
  Megaphone,
  MapPin,
  Search,
} from "lucide-react";
import { getPrismaClient } from "@/lib/database/prisma";
import { PublicImage } from "@/components/public/public-image";
import { ClosingCallout, SectionHeading } from "@/components/public/public-page";
import { PlatformShowcase } from "@/components/homepage/platform-showcase";
import { ScrollReveal } from "@/components/homepage/scroll-reveal";
import { HomepageScrollStory } from "@/components/homepage/homepage-scroll-story";

async function HomepageJournalPosts() {
  const posts = await getPrismaClient().blogPost.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { updatedAt: "desc" }],
    take: 2,
    select: { id: true, slug: true, title: true, excerpt: true, contentHtml: true, thumbnailUrl: true, thumbnailAlt: true, category: { select: { name: true } } },
  }).catch((error) => {
    console.error("[homepage/journal] Could not load published articles:", error);
    return [];
  });

  if (!posts.length) return null;

  return <div className="mt-8 grid gap-4 md:grid-cols-2">
    {posts.map((post) => {
      const wordCount = post.contentHtml.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
      const readingTime = Math.max(1, Math.ceil(wordCount / 200));
      return <Link key={post.id} href={`/blogs/${encodeURIComponent(post.slug)}`} className="group flex flex-col overflow-hidden rounded-md border border-border bg-white transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:flex-row">
        <div className="relative min-h-40 overflow-hidden border-b border-slate-100 bg-[#f1f5f9] sm:min-h-0 sm:w-2/5 sm:border-b-0 sm:border-r">
          {post.thumbnailUrl ? <PublicImage src={post.thumbnailUrl} alt={post.thumbnailAlt || post.title} fill sizes="(max-width: 640px) 100vw, (max-width: 768px) 40vw, 20vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" /> : <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center"><Globe2 size={22} className="text-primary" /></span>}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <span className="text-[10px] font-bold uppercase tracking-[.14em] text-primary">{post.category?.name || "Insights"} · {readingTime} min read</span>
          <h3 className="mt-2 font-heading text-base font-bold leading-snug text-slate-900 group-hover:text-primary">{post.title}</h3>
          {post.excerpt && <p className="mt-2 flex-1 text-sm leading-6 text-foreground-muted">{post.excerpt}</p>}
          <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-primary">Read article <ArrowRight size={14} /></span>
        </div>
      </Link>;
    })}
  </div>;
}

function HomepageJournalSkeleton() {
  return <div aria-label="Loading latest articles" aria-busy="true" className="mt-8 grid animate-pulse gap-4 md:grid-cols-2">
    {[0, 1].map((item) => <div key={item} className="flex min-h-40 overflow-hidden rounded-md border border-slate-200 bg-white sm:min-h-44"><div className="w-2/5 bg-slate-100" /><div className="flex flex-1 flex-col gap-3 p-5"><div className="h-3 w-2/5 bg-slate-100" /><div className="h-5 w-4/5 bg-slate-200" /><div className="h-3 w-full bg-slate-100" /><div className="h-3 w-2/3 bg-slate-100" /></div></div>)}
  </div>;
}

const services = [
  {
    icon: Code2,
    visual: "application",
    title: "Custom web applications",
    description: "Purpose-built apps shaped around your team, customers, and day-to-day work.",
  },
  {
    icon: Globe2,
    visual: "website",
    title: "Website development",
    description: "Clear, responsive websites that make your offer easy to understand.",
  },
  {
    icon: Search,
    visual: "seo",
    title: "SEO",
    description: "A strong search foundation that helps the right people find your business.",
  },
  {
    icon: MapPin,
    visual: "local",
    title: "Local SEO",
    description: "Help nearby customers find your services and know how to reach you.",
  },
  {
    icon: BarChart3,
    visual: "marketing",
    title: "Digital marketing",
    description: "Thoughtful campaigns that connect your message with your audience.",
  },
  {
    icon: Megaphone,
    visual: "social",
    title: "Social Media Marketing",
    description: "Build a consistent presence and connect with your audience across social channels.",
  },
];

const serviceImages: Record<string, string> = { application: "/services/custom-web-applications.png", website: "/services/website-design-development.png", seo: "/services/search-engine-optimization.png", local: "/services/local-seo.png", marketing: "/services/digital-marketing.png", social: "/services/social-media-marketing.png" };
const serviceSlugs: Record<string, string> = { application: "custom-web-applications", website: "custom-business-website-design-development", seo: "search-engine-optimization", local: "local-seo", marketing: "digital-marketing", social: "social-media-marketing" };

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

function ServiceCardArtwork({ visual }: { visual: string }) {
  return <svg aria-hidden="true" viewBox="0 0 160 110" className="pointer-events-none absolute -bottom-1 -right-1 -z-10 h-[92px] w-[136px] opacity-80 transition-transform duration-300 group-hover:translate-x-1 group-hover:translate-y-0.5 sm:h-[104px] sm:w-[152px]">
    <circle cx="126" cy="104" r="53" fill="#eff6ff" fillOpacity=".72" />
    <path d="M74 109a54 54 0 0 1 54-54" fill="none" stroke="#bfdbfe" strokeWidth="1.2" />
    {visual === "application" && <g fill="none" stroke="#3b82f6" strokeOpacity=".42" strokeWidth="1.4"><path d="M86 80h21v-18h20m-41 18v18h29m-8-36v-9"/><rect x="80" y="73" width="12" height="12" rx="3" fill="#dbeafe"/><rect x="121" y="56" width="12" height="12" rx="3" fill="#ccfbf1" stroke="#14b8a6"/><rect x="108" y="92" width="12" height="12" rx="3" fill="#dbeafe"/><circle cx="115" cy="48" r="3" fill="#14b8a6" stroke="none"/></g>}
    {visual === "website" && <g><rect x="78" y="56" width="59" height="43" rx="4" fill="#fff" fillOpacity=".72" stroke="#60a5fa" strokeOpacity=".48"/><path d="M78 66h59" stroke="#93c5fd"/><circle cx="84" cy="61" r="1.5" fill="#2563eb"/><circle cx="90" cy="61" r="1.5" fill="#14b8a6"/><rect x="84" y="72" width="23" height="19" rx="2" fill="#dbeafe"/><path d="M113 74h17m-17 6h17m-17 6h11" stroke="#94a3b8" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round"/><rect x="84" y="94" width="18" height="2" rx="1" fill="#14b8a6"/></g>}
    {visual === "seo" && <g fill="none" stroke="#2563eb" strokeOpacity=".5" strokeWidth="2"><circle cx="111" cy="78" r="17"/><circle cx="111" cy="78" r="9" stroke="#14b8a6" strokeDasharray="2 3"/><path d="m124 91 12 12" strokeWidth="4" strokeLinecap="round"/><path d="M87 99V88m9 11V80m9 19V70" stroke="#14b8a6" strokeWidth="3" strokeLinecap="round"/></g>}
    {visual === "local" && <g><path d="M83 55v46m18-52v50m18-44v45m-42-30h58m-58 17h58" stroke="#93c5fd" strokeOpacity=".55"/><path d="M119 62c-8 0-14 6-14 14 0 10 14 24 14 24s14-14 14-24c0-8-6-14-14-14Z" fill="#fff" fillOpacity=".85" stroke="#2563eb" strokeOpacity=".58" strokeWidth="1.5"/><circle cx="119" cy="76" r="4" fill="#14b8a6"/></g>}
    {visual === "marketing" && <g><path d="M78 100h60M82 98V84h8v14m6 0V74h8v24m6 0V66h8v32m6 0V57h8v41" fill="#bfdbfe" fillOpacity=".72" stroke="#3b82f6" strokeOpacity=".45"/><path d="m82 79 17-8 15 2 17-18" fill="none" stroke="#0d9488" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M125 55h6v6" fill="none" stroke="#0d9488" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="99" cy="71" r="2" fill="#0d9488"/><circle cx="114" cy="73" r="2" fill="#0d9488"/></g>}
    {visual === "social" && <g fill="none" stroke="#3b82f6" strokeOpacity=".6" strokeWidth="2"><rect x="75" y="60" width="48" height="31" rx="5" fill="#fff"/><path d="M87 91v9l13-9"/><rect x="100" y="48" width="37" height="27" rx="5" fill="#ccfbf1" stroke="#14b8a6"/><path d="M110 59h17m-17 6h12"/></g>}
  </svg>;
}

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
  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-[#1b376d] bg-[#071a43] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_43%,rgba(37,99,235,0.25),transparent_35%),radial-gradient(ellipse_at_7%_90%,rgba(14,116,144,0.16),transparent_38%),linear-gradient(115deg,#071a43_0%,#0b2055_56%,#071a43_100%)]"/>
        <div aria-hidden="true" className="home-grid pointer-events-none absolute inset-0 -z-10 opacity-20"/>
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-16 lg:px-10 lg:py-24">
          <div className="relative z-10">
            <p className="inline-flex items-center border-l-2 border-sky-400 bg-white/[.06] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[.18em] text-sky-200">Digital services for growing businesses</p>
            <h1 className="mt-6 max-w-3xl font-heading text-[2.65rem] font-extrabold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-[3.5rem] xl:text-[4rem]">Websites, apps &amp; digital growth <span className="text-sky-300">working together.</span></h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">Custom web applications, website development, SEO, local SEO, and digital marketing—coordinated by one team.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/project-request" className="inline-flex h-13 items-center gap-3 rounded-md bg-blue-600 px-5 text-sm font-bold text-white transition-colors hover:bg-blue-500 sm:h-14 sm:px-6">Tell us about your project <ArrowUpRight size={17}/></Link>
              <Link href="/services" className="inline-flex h-13 items-center gap-3 rounded-md border border-white/20 bg-white/[.04] px-5 text-sm font-semibold text-white transition-colors hover:bg-white/[.08] sm:h-14 sm:px-6">Explore services <ArrowRight size={17}/></Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-slate-300">
              <span className="inline-flex items-center gap-2"><Check size={15} className="text-emerald-300"/> Clear milestones</span>
              <span className="inline-flex items-center gap-2"><Check size={15} className="text-emerald-300"/> One connected team</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl py-4 sm:py-7">
            <div aria-hidden="true" className="absolute inset-[8%_3%] rounded-full bg-blue-500/15 blur-3xl"/>
            <div className="relative mx-auto aspect-[1.12] w-[94%] max-w-[540px]">
              <div className="absolute inset-x-[10%] top-[14%] h-[66%] -rotate-3 rounded-lg border border-sky-200/20 bg-[#0d2a5e]"/>
              <div className="absolute inset-x-[7%] top-[11%] h-[72%] overflow-hidden rounded-lg border border-sky-100/35 bg-[#0b2453] shadow-2xl shadow-black/35" style={{transform:"perspective(1100px) rotateY(-9deg) rotateX(2deg)"}}>
                <div className="flex h-9 items-center gap-1.5 border-b border-white/10 bg-[#0c2048] px-3 sm:h-11 sm:px-4"><span className="size-1.5 rounded-full bg-sky-300/80"/><span className="size-1.5 rounded-full bg-white/25"/><span className="size-1.5 rounded-full bg-white/25"/><span className="ml-2 h-2 w-24 rounded-full bg-white/10"/></div>
                <div className="grid grid-cols-[26%_1fr]">
                  <div className="border-r border-white/10 bg-[#091c43] p-3 sm:p-4"><div className="mb-5 h-2 w-3/4 bg-sky-300/30"/>{[1,2,3,4].map(n=><div key={n} className="mb-3 h-1.5 w-4/5 rounded bg-white/15"/>)}</div>
                  <div className="p-3 sm:p-5"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-sky-200/70">Digital workspace</p><p className="mt-1 text-xs font-semibold text-white sm:text-sm">Built around your next step</p>
                    <div className="mt-4 grid grid-cols-3 gap-2">{["WEB","SEARCH","GROWTH"].map(label=><div key={label} className="border border-white/10 bg-white/[.035] p-2"><p className="text-[8px] font-bold text-sky-200">{label}</p><div className="mt-2 h-1 w-4/5 bg-white/15"/></div>)}</div>
                    <div className="mt-3 border border-white/10 bg-[#0d2a5e] p-3"><p className="text-[8px] font-semibold text-slate-300">Visibility over time</p><div className="mt-2 flex h-12 items-end gap-1 px-2 sm:h-16">{[25,38,32,54,46,66,58,82,72,100].map((h,i)=><span key={i} className="flex-1 bg-gradient-to-t from-blue-500/30 to-sky-300/85" style={{height:h+"%"}}/>)}</div></div>
                  </div>
                </div>
              </div>
              <div className="absolute bottom-[3%] left-0 border border-white/15 bg-[#0b1b3d] px-4 py-3 shadow-xl"><span className="block text-[9px] font-bold uppercase tracking-[.12em] text-white">One connected team</span><span className="mt-1 block text-[8px] text-slate-400">Plan · build · grow</span></div>
              <div className="absolute right-0 top-[2%] border border-white/15 bg-[#0c2149] px-3 py-2 text-[9px] font-bold uppercase tracking-[.12em] text-sky-100">Digital, made useful</div>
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
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => {
              const Icon = service.icon;
              return (
                <Link key={service.title} href={"/services/" + serviceSlugs[service.visual]} className="group relative isolate flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white p-5 transition duration-250 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-950/[.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:p-6">
                  <ServiceCardArtwork visual={service.visual} />
                  
                  <span className="flex items-center justify-between"><span className="text-[10px] font-bold tracking-[.16em] text-slate-600">0{index + 1}</span><span className="flex size-9 items-center justify-center border border-blue-100 bg-blue-50/90 text-primary transition-colors group-hover:border-blue-200 group-hover:bg-blue-100"><Icon size={17} /></span></span>
                  <h3 className="mt-4 font-heading text-base font-bold leading-5 text-slate-900 transition-colors group-hover:text-primary">{service.title}</h3>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-foreground-muted">{service.description}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-bold text-primary">Learn more <ArrowUpRight size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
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
          <p className="mt-3 text-center text-[11px] text-slate-600">Illustrative project concepts, not client case studies.</p>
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
          <Suspense fallback={<HomepageJournalSkeleton />}><HomepageJournalPosts /></Suspense>
        </div>
      </section>

      <ClosingCallout title="Ready to move your next idea forward?" description="Tell us what you are working toward. We’ll help you find a clear place to start." />
    </main>
  );
}
