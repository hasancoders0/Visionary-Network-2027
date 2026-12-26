import { notFound } from "next/navigation";
import Link from "next/link";
import { PublicImage } from "@/components/public/public-image";
import { ServiceRichDescription } from "@/components/public/service-rich-description";
import { StructuredData } from "@/lib/seo/structured-data";
import { absoluteUrl, publicMetadata } from "@/lib/seo/public-seo";
import { getCatalogPage, type CatalogKind } from "@/lib/seo/catalog-pages";

const labels: Record<CatalogKind, string> = { products: "Products", tools: "Tools", "case-studies": "Case studies", "service-areas": "Service areas" };
export async function catalogMetadata(kind: CatalogKind, slug: string) {
  const page = await getCatalogPage(kind, slug);
  if (!page) notFound();
  return publicMetadata({ path: "/" + kind + "/" + encodeURIComponent(slug), title: page.metaTitle || page.title, description: page.metaDescription || page.description, image: page.image });
}
function safeExternalUrl(value?: string | null) {
  try { const url = new URL(value || ""); return ["http:", "https:"].includes(url.protocol) ? url.href : null; } catch { return null; }
}
export async function CatalogDetail({ kind, slug }: { kind: CatalogKind; slug: string }) {
  const page = await getCatalogPage(kind, slug);
  if (!page) notFound();
  const url = absoluteUrl("/" + kind + "/" + encodeURIComponent(slug));
  const external = safeExternalUrl(page.externalUrl);
  return <main className="bg-slate-50 px-5 py-12 sm:px-8 lg:px-10">
    <StructuredData data={{ "@context": "https://schema.org", "@type": "WebPage", name: page.title, description: page.description, url, ...(page.image ? { image: absoluteUrl(page.image) } : {}) }}/>
    <div className="mx-auto max-w-5xl">
      <nav aria-label="Breadcrumb" className="mb-6 flex gap-2 text-sm text-slate-600"><Link href="/">Home</Link><span>/</span><Link href={"/" + kind}>{labels[kind]}</Link><span>/</span><span aria-current="page">{page.title}</span></nav>
      <article className="rounded-lg border border-slate-200 bg-white p-6 sm:p-10">
        <h1 className="font-heading text-4xl font-bold tracking-tight text-slate-950">{page.title}</h1>
        <p className="mt-4 text-lg leading-8 text-slate-600">{page.description}</p>
        {page.image && <div className="relative mt-7 aspect-video overflow-hidden rounded-md bg-slate-100"><PublicImage src={page.image} alt={page.alt || page.title} fill priority sizes="(max-width: 1024px) 100vw, 960px" className="object-cover"/></div>}
        {page.html && <div className="mt-8"><ServiceRichDescription html={page.html}/></div>}
        {page.sections?.map(section => <section key={section.title} className="mt-8"><h2 className="text-2xl font-bold text-slate-950">{section.title}</h2><p className="mt-3 whitespace-pre-line leading-7 text-slate-600">{section.text}</p></section>)}
        {external && <a href={external} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex rounded-md bg-primary px-5 py-3 font-semibold text-white">Open {kind === "tools" ? "tool" : "product"}</a>}
      </article>
    </div>
  </main>;
}
