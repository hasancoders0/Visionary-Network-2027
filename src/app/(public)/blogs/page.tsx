import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpenText, Clock3, Sparkles } from "lucide-react";
import { blogPosts } from "@/data/blog-posts";
import { SectionHeading, ClosingCallout } from "@/components/public/public-page";

export const metadata = { title: "Insights" };

const themes = {
  blue: "from-blue-100 via-sky-50 to-white text-blue-700",
  green: "from-emerald-100 via-teal-50 to-white text-emerald-700",
  amber: "from-amber-100 via-orange-50 to-white text-amber-700",
};

export default function BlogsPage() {
  const [featured, ...articles] = blogPosts;

  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-border bg-gradient-to-br from-white via-[#F8FBFF] to-[#F0FAF7]">
        <div className="pointer-events-none absolute -right-24 top-0 -z-10 size-[28rem] rounded-full bg-blue-200/40 blur-3xl" />
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3.5 py-2 text-xs font-bold uppercase tracking-[.16em] text-primary shadow-sm"><Sparkles size={14} className="text-success" /> The Visionary journal</p>
          <div className="mt-7 grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
            <div><h1 className="font-heading text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-6xl">Ideas for better digital work.</h1><p className="mt-5 max-w-xl text-base leading-7 text-foreground-muted sm:text-lg">Practical notes on planning, building, and growing online—written to help you take the next step with clarity.</p></div>
            <div className={"relative overflow-hidden rounded-md bg-gradient-to-br p-6 sm:p-8 " + themes[featured.theme]}>
              <span className="absolute -right-14 -top-20 size-64 rounded-full border border-current/10" /><span className="absolute -right-4 -top-10 size-44 rounded-full border border-current/10" />
              <div className="relative flex min-h-56 flex-col justify-between rounded-md border border-white/70 bg-white/60 p-5 backdrop-blur-sm">
                <div className="flex items-center justify-between"><span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.14em]">{featured.category}</span><BookOpenText size={20} /></div>
                <div><p className="text-xs font-semibold opacity-70">FEATURED NOTE</p><h2 className="mt-2 max-w-lg font-heading text-2xl font-extrabold leading-tight sm:text-3xl">{featured.title}</h2><Link href={"/blogs/" + featured.slug} className="mt-4 inline-flex items-center gap-2 text-sm font-bold">Read the article <ArrowUpRight size={16} /></Link></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading eyebrow="Latest insights" title="A little knowledge goes a long way." description="Short, practical reads from the work we do every day." />
            <span className="text-xs font-semibold text-slate-500">{blogPosts.length} articles</span>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {articles.map((post) => (
              <article key={post.slug} className="group overflow-hidden rounded-lg border border-border bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/5">
                <Link href={"/blogs/" + post.slug} className={"relative flex h-48 items-end overflow-hidden bg-gradient-to-br p-5 " + themes[post.theme]}>
                  <span className="absolute -right-8 -top-14 size-48 rounded-full border border-current/10" /><span className="absolute right-9 top-2 size-28 rounded-full border border-current/10" />
                  <span className="absolute right-6 top-6 flex size-12 items-center justify-center rounded-md bg-white/80 shadow-sm"><BookOpenText size={21} /></span>
                  <span className="relative rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.14em]">{post.category}</span>
                </Link>
                <div className="p-5 sm:p-6">
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400"><Clock3 size={13} />{post.readingTime}<span>·</span><span>Visionary Network</span></div>
                  <h2 className="mt-4 font-heading text-xl font-bold leading-snug text-slate-900 group-hover:text-primary"><Link href={"/blogs/" + post.slug}>{post.title}</Link></h2>
                  <p className="mt-3 min-h-12 text-sm leading-6 text-foreground-muted">{post.excerpt}</p>
                  <Link href={"/blogs/" + post.slug} className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-primary">Read article <ArrowRight size={14} className="transition group-hover:translate-x-1" /></Link>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-10 rounded-md border border-blue-100 bg-blue-50/70 p-6 sm:flex sm:items-center sm:justify-between sm:p-8">
            <div><p className="font-heading text-lg font-bold text-slate-900">Have a topic you’d like us to cover?</p><p className="mt-1 text-sm text-slate-600">Send us a note with the question you’re working through.</p></div>
            <Link href="/project-request" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary sm:mt-0">Share your question <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
      <ClosingCallout title="Want help applying an idea to your business?" description="Let’s talk about the challenge behind the question and find a useful next move." />
    </main>
  );
}
