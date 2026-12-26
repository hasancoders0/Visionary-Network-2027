import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpen, Compass, House } from "lucide-react";

export function PublicNotFoundPage() {
  return <main className="relative isolate overflow-hidden bg-[#f5f8fc] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_20%,rgba(191,219,254,0.5),transparent_45%)]"/>
    <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.15fr_.85fr] lg:gap-16">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Error 404</p>
        <h1 className="mt-4 font-heading text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">Page not found</h1>
        <p className="mt-5 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">The page you’re looking for may have moved, been removed, or the address may be incorrect. Explore the links below to find your way back.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"><House size={17} aria-hidden="true"/>Back to home</Link>
          <Link href="/blogs" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-primary hover:text-primary"><BookOpen size={17} aria-hidden="true"/>Browse insights</Link>
        </div>
      </section>
      <div aria-hidden="true" className="relative mx-auto flex aspect-[5/4] w-full max-w-md items-center justify-center overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
        <div className="absolute inset-0 home-grid opacity-30"/><div className="absolute h-48 w-48 rounded-full border border-blue-200 bg-blue-50/70 sm:h-60 sm:w-60"/>
        <div className="relative flex flex-col items-center gap-2 text-primary"><Compass size={54} strokeWidth={1.4}/><span className="font-heading text-6xl font-bold tracking-tight sm:text-7xl">404</span></div>
      </div>
    </div>
    <nav aria-label="Explore the website" className="mx-auto mt-12 max-w-6xl border-t border-blue-100 pt-6">
      <p className="mb-3 text-sm font-semibold text-slate-700">Explore the website</p>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {[["/services", "Services"], ["/case-studies", "Case studies"], ["/products", "Products"], ["/contact", "Contact"]].map(([href, label]) =>
          <Link key={href} href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{label}<ArrowUpRight size={14} aria-hidden="true"/></Link>)}
      </div>
    </nav>
  </main>;
}
