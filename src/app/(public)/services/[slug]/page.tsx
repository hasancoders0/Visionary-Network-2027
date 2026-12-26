import { publicMetadata, absoluteUrl } from "@/lib/seo/public-seo";
import { StructuredData } from "@/lib/seo/structured-data";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { ServiceRichDescription } from "@/components/public/service-rich-description";
import { PublicImage } from "@/components/public/public-image";
import { getPrismaClient } from "@/lib/database/prisma";

type PackageView = { name?: string; description?: string; price?: string; deliveryDays?: string; revisions?: string; features?: string };
type GalleryView = { url: string; name: string; alt: string };

const getPublishedService = cache(async (slug: string) => {
  return getPrismaClient().service.findFirst({ where: { slug, status: "PUBLISHED" }, select: { title: true, slug: true, summary: true, descriptionHtml: true, thumbnailUrl: true, thumbnailAlt: true, gallery: true, packages: true, faqs: true, requirements: true, tags: true, metaTitle: true, metaDescription: true, primaryKeyword: true, category: { select: { name: true } } } });
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await getPublishedService(slug);
  if (!service) notFound();
  return publicMetadata({ path: "/services/" + encodeURIComponent(slug), title: service.metaTitle || service.title, description: service.metaDescription || service.summary, image: service.thumbnailUrl });
}

export default async function PublishedServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await getPublishedService(slug);
  if (!service) notFound();
  const packages = (service.packages && typeof service.packages === "object" ? service.packages : {}) as Record<string, PackageView>;
  const gallery = Array.isArray(service.gallery) ? service.gallery.filter((item): item is GalleryView => Boolean(item && typeof item === "object" && "url" in item && typeof item.url === "string")) : [];
  const faqs = Array.isArray(service.faqs) ? service.faqs.filter((item): item is { question: string; answer: string } => Boolean(item && typeof item === "object" && "question" in item && "answer" in item && typeof item.question === "string" && typeof item.answer === "string")) : [];
  const requirements = Array.isArray(service.requirements) ? service.requirements.filter((item): item is string => typeof item === "string") : [];
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8 lg:py-12">
    <StructuredData data={{ "@context": "https://schema.org", "@type": "Service", name: service.title, description: service.summary, url: absoluteUrl("/services/" + encodeURIComponent(slug)), ...(service.thumbnailUrl ? { image: absoluteUrl(service.thumbnailUrl) } : {}) }}/>
    <div className="mx-auto max-w-6xl">
      <header className="relative isolate overflow-hidden rounded-md border border-slate-200 bg-[#f5f9ff] p-6 text-slate-950 sm:p-9 lg:p-11">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_84%_52%,rgba(186,230,253,.58),transparent_32%),radial-gradient(ellipse_at_100%_0%,rgba(204,251,241,.34),transparent_35%),linear-gradient(112deg,#ffffff_0%,#f8fbff_52%,#eef6ff_100%)]" />
        <svg aria-hidden="true" viewBox="0 0 1200 360" preserveAspectRatio="xMaxYMid slice" className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <defs>
            <radialGradient id="service-hero-glow"><stop stopColor="#38bdf8" stopOpacity=".2"/><stop offset="1" stopColor="#38bdf8" stopOpacity="0"/></radialGradient>
            <linearGradient id="service-panel" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#ffffff" stopOpacity=".98"/><stop offset="1" stopColor="#dbeafe" stopOpacity=".82"/></linearGradient>
            <linearGradient id="service-accent" x1="0" x2="1" y1="1" y2="0"><stop stopColor="#2563eb" stopOpacity=".9"/><stop offset="1" stopColor="#14b8a6" stopOpacity=".8"/></linearGradient>
          </defs>
          <circle cx="1010" cy="180" r="240" fill="url(#service-hero-glow)"/>
          <g fill="none" stroke="#60a5fa" strokeOpacity=".16"><circle cx="1000" cy="180" r="150"/><circle cx="1000" cy="180" r="190" strokeDasharray="2 7"/><path d="M800 180h400M1000 0v360" strokeDasharray="2 8"/></g>
          <g transform="rotate(-5 1000 180)">
            <rect x="850" y="50" width="264" height="238" rx="14" fill="#dbeafe" fillOpacity=".64" stroke="#60a5fa" strokeOpacity=".28"/>
            <rect x="830" y="68" width="264" height="238" rx="14" fill="url(#service-panel)" stroke="#3b82f6" strokeOpacity=".48"/>
            <path d="M844 105h236" stroke="#93c5fd" strokeOpacity=".5"/>
            <circle cx="850" cy="87" r="3" fill="#2563eb" fillOpacity=".65"/><circle cx="862" cy="87" r="3" fill="#0d9488" fillOpacity=".5"/><circle cx="874" cy="87" r="3" fill="#94a3b8" fillOpacity=".55"/>
            <rect x="850" y="119" width="64" height="128" rx="5" fill="#eff6ff" stroke="#bfdbfe" strokeOpacity=".8"/>
            <rect x="861" y="132" width="40" height="4" rx="2" fill="#2563eb" fillOpacity=".48"/>
            <rect x="861" y="147" width="30" height="3" rx="1.5" fill="#94a3b8" fillOpacity=".45"/><rect x="861" y="158" width="37" height="3" rx="1.5" fill="#94a3b8" fillOpacity=".35"/><rect x="861" y="169" width="25" height="3" rx="1.5" fill="#94a3b8" fillOpacity=".35"/>
            <rect x="861" y="191" width="41" height="25" rx="4" fill="#dbeafe"/><path d="M866 209l8-8 6 4 8-9 10 6" fill="none" stroke="url(#service-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <rect x="927" y="119" width="147" height="57" rx="5" fill="#ffffff" stroke="#dbeafe"/><rect x="940" y="131" width="48" height="4" rx="2" fill="#64748b" fillOpacity=".5"/><rect x="940" y="141" width="27" height="3" rx="1.5" fill="#94a3b8" fillOpacity=".42"/>
            <g fill="#dbeafe"><rect x="940" y="154" width="21" height="12" rx="2"/><rect x="966" y="150" width="21" height="16" rx="2"/><rect x="992" y="146" width="21" height="20" rx="2"/><rect x="1018" y="140" width="21" height="26" rx="2"/><rect x="1044" y="133" width="19" height="33" rx="2"/></g>
            <rect x="927" y="187" width="147" height="61" rx="5" fill="#eff6ff" stroke="#bfdbfe" strokeOpacity=".8"/>
            <path d="M940 231l21-14 17 7 20-23 16 8 26-15 22 5" fill="none" stroke="url(#service-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M940 235h123" stroke="#bfdbfe" strokeWidth="1"/><path d="M940 200v35m31-35v35m31-35v35m31-35v35m30-35v35" stroke="#bfdbfe" strokeOpacity=".55" strokeWidth="1"/>
          </g>
          <g transform="rotate(5 778 240)"><rect x="744" y="214" width="98" height="70" rx="9" fill="url(#service-panel)" stroke="#60a5fa" strokeOpacity=".45"/><circle cx="763" cy="234" r="8" fill="#dbeafe"/><path d="M759 234h8m-4-4v8" stroke="#2563eb" strokeWidth="1.5" strokeLinecap="round"/><rect x="778" y="229" width="50" height="4" rx="2" fill="#64748b" fillOpacity=".5"/><rect x="778" y="239" width="34" height="3" rx="1.5" fill="#94a3b8" fillOpacity=".45"/><rect x="759" y="254" width="69" height="16" rx="3" fill="#dbeafe"/><path d="M766 264l9-5 7 3 8-6 8 4 10-3 9 2" fill="none" stroke="url(#service-accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></g>
          <g fill="#0d9488"><circle cx="1134" cy="82" r="3.5"/><circle cx="1158" cy="284" r="3.5"/><circle cx="784" cy="111" r="3"/></g>
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-white/95 via-white/85 to-transparent" />
        <div className="max-w-4xl">
          {service.category?.name && <p className="inline-flex items-center gap-2 border border-blue-100 bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-primary"><span className="size-1.5 rounded-full bg-emerald-500" />{service.category.name}</p>}
          <h1 className="mt-4 max-w-3xl font-heading text-3xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-4xl lg:text-[2.8rem]">{service.title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">{service.summary}</p>
        </div>
      </header>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
         
          {service.thumbnailUrl && <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-slate-100"><PublicImage src={service.thumbnailUrl} alt={service.thumbnailAlt || service.title} fill priority sizes="(max-width: 1024px) 100vw, 800px" className="object-cover"/></div>}
          <ServiceRichDescription html={service.descriptionHtml}/>
          {gallery.length > 0 && <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">{gallery.map((image, index) => <div key={`${image.url}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-md bg-slate-100"><PublicImage src={image.url} alt={image.alt || image.name} fill sizes="(max-width: 640px) 50vw, 240px" className="object-cover"/></div>)}</div>}
          {requirements.length > 0 && <section className="mt-9 border-t border-slate-200 pt-6"><h2 className="font-heading text-lg font-bold text-slate-900">What we need from you</h2><ul className="mt-3 space-y-2">{requirements.map((item) => <li key={item} className="flex gap-2 text-sm leading-6 text-slate-600"><Check size={16} className="mt-1 shrink-0 text-emerald-600"/>{item}</li>)}</ul></section>}
          {faqs.length > 0 && <section className="mt-9 border-t border-slate-200 pt-6"><h2 className="font-heading text-lg font-bold text-slate-900">Frequently asked questions</h2><div className="mt-4 space-y-4">{faqs.map((faq, index) => <div key={`${faq.question}-${index}`} className="border-b border-slate-100 pb-4 last:border-0"><h3 className="text-sm font-bold text-slate-800">{faq.question}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{faq.answer}</p></div>)}</div></section>}
        </article>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          {(["basic", "standard", "premium"] as const).map((key) => { const offer = packages[key]; if (!offer) return null; return <section key={key} className={`rounded-md border bg-white p-5 shadow-sm ${key === "standard" ? "border-blue-300" : "border-slate-200"}`}><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{key} package</p><div className="mt-1 flex items-start justify-between gap-3"><h2 className="font-heading text-base font-bold text-slate-900">{offer.name || key}</h2><span className="text-lg font-extrabold text-slate-950">{offer.price ? `$${offer.price}` : "Contact us"}</span></div>{offer.description && <p className="mt-2 text-sm leading-5 text-slate-600">{offer.description}</p>}<div className="mt-3 flex gap-4 text-xs text-slate-500"><span><Clock3 size={13} className="mr-1 inline"/>{offer.deliveryDays || "—"} days</span><span>{offer.revisions || "—"} revisions</span></div>{offer.features && <ul className="mt-3 space-y-1.5">{offer.features.split("\n").filter(Boolean).map((feature) => <li key={feature} className="text-xs text-slate-600"><Check size={13} className="mr-1.5 inline text-emerald-600"/>{feature}</li>)}</ul>}<Link href={`/project-request?type=service&item=${encodeURIComponent(service.title)}&slug=${encodeURIComponent(service.slug)}&package=${key}`} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-xs font-bold text-white hover:bg-primary-hover">Discuss this package<ArrowRight size={14}/></Link></section>; })}
        </aside>
      </div>
    </div>
  </main>;
}
