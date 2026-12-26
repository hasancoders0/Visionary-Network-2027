import { publicMetadata, absoluteUrl } from "@/lib/seo/public-seo";
import { StructuredData } from "@/lib/seo/structured-data";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CalendarDays, Clock3, UserRound } from "lucide-react";
import { getPrismaClient } from "@/lib/database/prisma";
import { defaultSiteSettings, getSiteSettings } from "@/lib/site/settings";
import { ServiceRichDescription } from "@/components/public/service-rich-description";
import { PublicImage } from "@/components/public/public-image";
import { BlogShareActions } from "@/components/public/blog-share-actions";
import { ClosingCallout } from "@/components/public/public-page";

type Props = { params: Promise<{ slug: string }> };

const getPost = cache(async (slug: string) => getPrismaClient().blogPost.findFirst({
  where: { slug, status: "PUBLISHED" },
  select: {
    id: true, categoryId: true, title: true, slug: true, excerpt: true, contentHtml: true,
    thumbnailUrl: true, thumbnailAlt: true, metaTitle: true, metaDescription: true,
    publishedAt: true, updatedAt: true, tags: true,
    category: { select: { name: true } },
    author: { select: {
      adminProfile: { select: { name: true, image: true, title: true, publicIntroduction: true, bio: true } },
      employeeProfile: { select: { name: true, image: true, title: true, publicIntroduction: true, bio: true } },
      salespersonProfile: { select: { name: true, image: true, title: true, publicIntroduction: true, bio: true } },
    } },
  },
}));

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const article = await getPost(slug);
  if (!article) notFound();
  return publicMetadata({ path: "/blogs/" + encodeURIComponent(slug), title: article.metaTitle || article.title, description: article.metaDescription || article.excerpt || undefined, image: article.thumbnailUrl, type: "article" });
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getPost(slug);
  if (!article) notFound();

  const profile = article.author?.adminProfile || article.author?.employeeProfile || article.author?.salespersonProfile;
  const site = await getSiteSettings().catch(() => defaultSiteSettings);
  const authorName = profile?.name?.trim() || site.siteTitle;
  const authorTitle = profile?.title?.trim() || "Editorial team";
  const authorBio = profile?.publicIntroduction?.trim() || profile?.bio?.trim();
  const wordCount = article.contentHtml.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const related = await getPrismaClient().blogPost.findMany({
    where: { status: "PUBLISHED", id: { not: article.id }, ...(article.categoryId ? { categoryId: article.categoryId } : {}) },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
    take: 3,
    select: { title: true, slug: true, excerpt: true, thumbnailUrl: true, thumbnailAlt: true, publishedAt: true, category: { select: { name: true } } },
  });
  const fallbackRelated = related.length ? related : await getPrismaClient().blogPost.findMany({
    where: { status: "PUBLISHED", id: { not: article.id } },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }], take: 3,
    select: { title: true, slug: true, excerpt: true, thumbnailUrl: true, thumbnailAlt: true, publishedAt: true, category: { select: { name: true } } },
  });

  const publishedLabel = article.publishedAt
    ? new Intl.DateTimeFormat("en", { year: "numeric", month: "long", day: "numeric" }).format(article.publishedAt)
    : null;

  return <main className="bg-white">
    <StructuredData data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: article.title, description: article.metaDescription || article.excerpt || undefined, mainEntityOfPage: absoluteUrl("/blogs/" + encodeURIComponent(slug)), datePublished: article.publishedAt?.toISOString(), dateModified: article.updatedAt.toISOString(), ...(article.thumbnailUrl ? { image: absoluteUrl(article.thumbnailUrl) } : {}), author: { "@type": profile?.name ? "Person" : "Organization", name: authorName } }}/>
    <header className="relative isolate overflow-hidden border-b border-blue-100 bg-gradient-to-br from-slate-50 via-white to-blue-50/80">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 -z-10 h-[30rem] w-[30rem] rounded-full border border-blue-200/50 bg-[radial-gradient(circle_at_center,rgba(219,234,254,0.42),rgba(239,246,255,0.14)_48%,transparent_70%)]"/>
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-10 lg:py-24"><div className="mx-auto max-w-4xl text-center">
        {article.category?.name && <p className="text-xs font-bold uppercase tracking-[.17em] text-primary">{article.category.name}</p>}
        <h1 className="mt-4 font-heading text-4xl font-bold leading-[1.12] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.5rem]">{article.title}</h1>
        {article.excerpt && <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-slate-600">{article.excerpt}</p>}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-slate-600"><span className="inline-flex items-center gap-2 font-semibold text-slate-900"><UserRound size={16} className="text-primary"/>{authorName}</span>
        {publishedLabel && <span className="inline-flex items-center gap-2"><CalendarDays size={15}/><time dateTime={article.publishedAt!.toISOString()}>{publishedLabel}</time></span>}
        <span className="inline-flex items-center gap-2"><Clock3 size={15}/>{readingMinutes} min read</span></div>
      </div></div>
    </header>

    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14 lg:px-10 lg:py-14">
      <article className="min-w-0">
        {article.thumbnailUrl && <div className="relative mb-9 aspect-[16/9] overflow-hidden rounded border border-slate-200 bg-slate-100">
          <PublicImage src={article.thumbnailUrl} alt={article.thumbnailAlt || article.title} fill priority sizes="(max-width:1024px) 100vw, 850px" className="object-cover"/>
        </div>}
        <div className="mx-auto max-w-[760px]"><ServiceRichDescription html={article.contentHtml}/>
          {article.tags.length > 0 && <div className="mt-10 flex flex-wrap gap-2 border-t border-slate-200 pt-6" aria-label="Article topics">{article.tags.map((tag) => <span key={tag} className="border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">{tag}</span>)}</div>}
          <div className="mt-9 border-t border-slate-200 pt-6"><Link href="/project-request" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Discuss a project <ArrowUpRight size={15}/></Link></div>
        </div>
      </article>

      <aside className="space-y-5 self-start lg:sticky lg:top-24 lg:pt-1">
        <section className="border border-slate-200 bg-white p-5" aria-labelledby="article-author-heading">
          <p id="article-author-heading" className="text-xs font-bold uppercase tracking-[.15em] text-slate-500">About the author</p>
          <div className="mt-4 flex items-start gap-3">
            {profile?.image ? <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-slate-100"><PublicImage src={profile.image} alt={authorName} fill sizes="48px" className="object-cover"/></div> : !profile?.name?.trim() && site.faviconUrl ? <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-blue-50"><PublicImage src={site.faviconUrl} alt="" fill sizes="48px" className="object-contain p-1.5"/></div> : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-primary">{authorName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div>}
            <div><h2 className="font-semibold text-slate-950">{authorName}</h2><p className="mt-0.5 text-sm text-slate-500">{authorTitle}</p></div>
          </div>
          {authorBio && <p className="mt-4 text-sm leading-6 text-slate-600">{authorBio}</p>}
        </section>

        <section className="border border-slate-200 bg-white p-5" aria-labelledby="share-article-heading">
          <h2 id="share-article-heading" className="text-sm font-semibold text-slate-950">Share this article</h2>
          <p className="mt-1 text-sm text-slate-500">Pass this along to someone who may find it useful.</p>
          <BlogShareActions title={article.title}/>
        </section>

        {fallbackRelated.length > 0 && <section className="border border-slate-200 bg-white p-5" aria-labelledby="related-articles-heading">
          <h2 id="related-articles-heading" className="text-sm font-semibold text-slate-950">Related articles</h2>
          <div className="mt-4 divide-y divide-slate-100">{fallbackRelated.map((post) => <Link key={post.slug} href={`/blogs/${post.slug}`} className="group flex gap-3 py-3 first:pt-0 last:pb-0">
            <div className="relative h-[58px] w-[72px] shrink-0 overflow-hidden bg-slate-100">{post.thumbnailUrl ? <PublicImage src={post.thumbnailUrl} alt={post.thumbnailAlt || post.title} fill sizes="72px" className="object-cover transition group-hover:scale-105"/> : <div className="h-full w-full bg-gradient-to-br from-blue-50 to-slate-100"/>}</div>
            <div className="min-w-0"><p className="line-clamp-2 text-sm font-semibold leading-5 text-slate-800 transition group-hover:text-primary">{post.title}</p><p className="mt-1 text-xs text-slate-500">{post.category?.name || "Insight"}{post.publishedAt ? ` · ${new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(post.publishedAt)}` : ""}</p></div>
          </Link>)}</div>
        </section>}
      </aside>
    </div>
    <ClosingCallout title="Have a question about this topic?" description="Get in touch and tell us what you’re working through." />
  </main>;
}
