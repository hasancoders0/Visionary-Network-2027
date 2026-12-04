import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Clock3 } from "lucide-react";
import { blogPosts } from "@/data/blog-posts";
import { ClosingCallout } from "@/components/public/public-page";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = blogPosts.find((post) => post.slug === slug);
  return { title: article?.title ?? "Insights" };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = blogPosts.find((post) => post.slug === slug);
  if (!article) notFound();

  const theme = article.theme === "green" ? "from-emerald-100 to-teal-50 text-emerald-800" : article.theme === "amber" ? "from-amber-100 to-orange-50 text-amber-800" : "from-blue-100 to-sky-50 text-blue-800";

  return (
    <main>
      <article>
        <header className="relative isolate overflow-hidden border-b border-border bg-gradient-to-br from-white to-[#F3F8FF]">
          <div className="pointer-events-none absolute -right-28 top-0 -z-10 size-[28rem] rounded-full bg-blue-200/35 blur-3xl" />
          <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8 sm:py-20 lg:px-10 lg:py-24">
            <Link href="/blogs" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-primary"><ArrowLeft size={16} /> All insights</Link>
            <p className="mt-8 text-xs font-bold uppercase tracking-[.18em] text-primary">{article.category}</p>
            <h1 className="mt-4 font-heading text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-6xl">{article.title}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-foreground-muted">{article.excerpt}</p>
            <div className="mt-6 flex items-center gap-3 text-xs font-semibold text-slate-500"><span>Visionary Network</span><span className="size-1 rounded-full bg-slate-300" /><span className="inline-flex items-center gap-1.5"><Clock3 size={13} />{article.readingTime}</span></div>
          </div>
        </header>
        <div className={"mx-auto mt-10 flex min-h-56 max-w-4xl items-center justify-center overflow-hidden rounded-md bg-gradient-to-br px-6 " + theme}>
          <div className="relative text-center"><div className="absolute -left-16 -top-10 size-40 rounded-full border border-current/10" /><div className="absolute -right-16 -top-6 size-36 rounded-full border border-current/10" /><span className="relative text-xs font-bold uppercase tracking-[.22em]">Visionary journal</span></div>
        </div>
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:px-10 lg:py-16">
          <div className="mx-auto max-w-3xl">
            <p className="text-lg leading-8 text-slate-700">{article.introduction}</p>
            <div className="mt-10 space-y-9">
              {article.sections.map((section) => (
                <section key={section.heading} id={section.heading.toLowerCase().replaceAll(" ", "-")}>
                  <h2 className="font-heading text-2xl font-bold tracking-tight text-slate-900">{section.heading}</h2>
                  <div className="mt-4 space-y-4">{section.paragraphs.map((paragraph) => <p key={paragraph} className="text-base leading-8 text-foreground-muted">{paragraph}</p>)}</div>
                </section>
              ))}
            </div>
            <div className="mt-10 rounded-lg border border-blue-100 bg-blue-50/70 p-5">
              <p className="text-sm font-bold text-slate-900">Want to talk through your next step?</p>
              <Link href="/project-request" className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-primary">Start a project conversation <ArrowUpRight size={15} /></Link>
            </div>
          </div>
          <aside className="h-fit rounded-lg border border-border bg-white p-5 shadow-sm lg:sticky lg:top-28">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">In this article</p>
            <ul className="mt-4 space-y-3">{article.sections.map((section) => <li key={section.heading}><a href={"#" + section.heading.toLowerCase().replaceAll(" ", "-")} className="text-sm font-medium text-slate-600 hover:text-primary">{section.heading}</a></li>)}</ul>
          </aside>
        </div>
      </article>
      <ClosingCallout title="Have a project in mind?" description="Share a little about your goals and we’ll help turn them into a clear plan." />
    </main>
  );
}
