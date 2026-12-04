import type { ReactNode } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { LiquidButton } from "@/components/ui/liquid-button";

type PublicPageHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  visual?: ReactNode;
};

export function PublicPageHero({ eyebrow, title, description, visual }: PublicPageHeroProps) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border/70 bg-gradient-to-br from-white via-[#F8FBFF] to-[#F0FBF8]">
      <div className="pointer-events-none absolute -left-36 top-12 -z-10 size-[26rem] rounded-full bg-blue-200/35 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-0 -z-10 size-[25rem] rounded-full bg-emerald-100/70 blur-3xl" />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_.72fr] lg:items-center lg:px-10 lg:py-24">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/90 px-3.5 py-2 text-xs font-bold uppercase tracking-[.16em] text-primary shadow-sm">
            <Sparkles size={14} className="text-success" aria-hidden="true" /> {eyebrow}
          </p>
          <h1 className="mt-6 font-heading text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-foreground-muted sm:text-lg sm:leading-8">{description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ShimmerButton href="/project-request" icon={<ArrowUpRight size={16} aria-hidden="true" />}>Start a project</ShimmerButton>
            <LiquidButton href="/services">Explore services</LiquidButton>
          </div>
        </div>
        {visual && <div className="relative mx-auto w-full max-w-md">{visual}</div>}
      </div>
    </section>
  );
}

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  dark?: boolean;
};

export function SectionHeading({ eyebrow, title, description, align = "left", dark = false }: SectionHeadingProps) {
  const alignment = align === "center" ? "mx-auto text-center" : "";
  return (
    <div className={"max-w-2xl " + alignment}>
      {eyebrow && <p className={"text-xs font-bold uppercase tracking-[.2em] " + (dark ? "text-emerald-300" : "text-primary")}>{eyebrow}</p>}
      <h2 className={"mt-3 font-heading text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl " + (dark ? "text-white" : "text-slate-950")}>{title}</h2>
      {description && <p className={"mt-4 text-base leading-7 " + (dark ? "text-slate-300" : "text-foreground-muted")}>{description}</p>}
    </div>
  );
}

export function ClosingCallout({ title, description }: { title: string; description: string }) {
  return (
    <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-md bg-slate-950 px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
        <div className="pointer-events-none absolute -right-10 -top-28 size-80 rounded-full bg-blue-500/25 blur-3xl" />
        <div className="pointer-events-none absolute bottom-[-9rem] right-1/3 size-72 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="relative flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-300">Let’s build something useful</p>
            <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">{description}</p>
          </div>
          <ShimmerButton href="/project-request" size="lg" className="shrink-0 !bg-white !text-slate-950 hover:!bg-emerald-50" icon={<ArrowUpRight size={17} aria-hidden="true" />}>Start a project</ShimmerButton>
        </div>
      </div>
    </section>
  );
}
