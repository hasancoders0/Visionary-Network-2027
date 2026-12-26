import type { ReactNode } from "react";
import { PublicHeroIllustration } from "./public-hero-illustration";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Check, CircleHelp, type LucideIcon } from "lucide-react";

type PageSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};

export function PublicContentHero({ eyebrow, title, description, visual }: { eyebrow: string; title: string; description: string; visual?: ReactNode }) {
  const normalizedEyebrow = eyebrow.toLowerCase();
  const visualKind = normalizedEyebrow.includes("case") || normalizedEyebrow.includes("work") ? "case-studies"
    : normalizedEyebrow.includes("product") ? "products"
    : normalizedEyebrow.includes("services") ? "services"
    : normalizedEyebrow.includes("insight") ? "insights"
    : normalizedEyebrow.includes("team") ? "team"
    : normalizedEyebrow.includes("contact") ? "contact"
    : normalizedEyebrow.includes("question") ? "faq"
    : normalizedEyebrow.includes("project") ? "project"
    : normalizedEyebrow.includes("policy") || normalizedEyebrow.includes("policies") ? "policy"
    : normalizedEyebrow.includes("tracker") ? "tracker"
    : normalizedEyebrow.includes("tools") ? "tools"
    : normalizedEyebrow.includes("area") || normalizedEyebrow.includes("local") ? "service-areas"
    : "about";
  return (
    <section className="relative isolate overflow-hidden border-b border-blue-100 bg-[#f5f8fc]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_45%,rgba(191,219,254,0.52),transparent_34%),linear-gradient(120deg,#f8fafc_0%,#f1f6fd_58%,#f8fafc_100%)]" />
      <div aria-hidden="true" className="home-grid pointer-events-none absolute inset-0 -z-10 opacity-15" />
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.1fr_.9fr] lg:gap-12 lg:px-10 lg:py-[4.5rem]">
        <div className="max-w-3xl border-l-[3px] border-primary pl-5 sm:pl-7">
          <p className="text-[11px] font-bold uppercase tracking-[.15em] text-primary">{eyebrow}</p>
          <h1 className="mt-3 font-heading text-4xl font-bold leading-[1.1] tracking-tight text-slate-950 sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">{description}</p>
        </div>
        {visual ?? <PublicHeroIllustration kind={visualKind} />}
      </div>
    </section>
  );
}

export function EditorialPage({ eyebrow, title, description, sections, children, updatedAt }: {
  eyebrow: string;
  title: string;
  description: string;
  sections: PageSection[];
  children?: ReactNode;
  updatedAt?: string;
}) {
  return (
    <main>
      <PublicContentHero eyebrow={eyebrow} title={title} description={description} />
      <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        {updatedAt && <p className="mb-8 text-xs font-medium text-slate-500">Last updated: {updatedAt}</p>}
        <div className="space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="font-heading text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">{section.title}</h2>
              {section.paragraphs?.map((paragraph) => <p key={paragraph} className="mt-3 text-sm leading-7 text-foreground-muted sm:text-base">{paragraph}</p>)}
              {section.bullets && <ul className="mt-4 space-y-3">{section.bullets.map((item) => <li key={item} className="flex items-start gap-2.5 text-sm leading-6 text-slate-600"><Check size={16} className="mt-1 shrink-0 text-emerald-600" />{item}</li>)}</ul>}
            </section>
          ))}
        </div>
        {children}
      </div>
    </main>
  );
}

export function CollectionPage({ eyebrow, title, description, emptyTitle, emptyDescription, icon: Icon, linkHref, linkLabel }: {
  eyebrow: string;
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  icon: LucideIcon;
  linkHref?: string;
  linkLabel?: string;
}) {
  return (
    <main>
      <PublicContentHero eyebrow={eyebrow} title={title} description={description} />
      <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-5xl"><CollectionEmptyState title={emptyTitle} description={emptyDescription} icon={Icon} linkHref={linkHref} linkLabel={linkLabel} /></div>
      </section>
    </main>
  );
}

export function CollectionEmptyState({ title, description, icon: Icon, linkHref, linkLabel }: {
  title: string;
  description: string;
  icon: LucideIcon;
  linkHref?: string;
  linkLabel?: string;
}) {
  return (
    <div className="rounded-md border border-border bg-white px-6 py-12 text-center shadow-sm sm:px-10 sm:py-16">
      <span className="mx-auto flex size-12 items-center justify-center rounded-md bg-blue-50 text-primary"><Icon size={22} /></span>
      <h2 className="mt-5 font-heading text-2xl font-bold text-slate-950">{title}</h2>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-foreground-muted">{description}</p>
      {linkHref && linkLabel && <Link href={linkHref} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-primary-hover">{linkLabel}<ArrowRight size={15} /></Link>}
    </div>
  );
}

export function SimpleContactPanel() {
  return (
    <section className="mt-12 rounded-md border border-blue-100 bg-blue-50/70 p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-white text-primary"><CircleHelp size={19} /></span>
        <div><h2 className="font-heading text-lg font-bold text-slate-950">Need more information?</h2><p className="mt-1 text-sm leading-6 text-slate-600">Send us a project note and we’ll help identify a practical next step.</p><Link href="/project-request" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary">Start a project conversation<ArrowUpRight size={15} /></Link></div>
      </div>
    </section>
  );
}

export function PolicyDraftNotice() {
  return (
    <aside className="mt-10 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
      <strong className="font-bold">Draft policy.</strong> This page needs review against the final business details, project agreements, and applicable local requirements before it is treated as the published policy.
    </aside>
  );
}

