"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, BarChart3, Check, Globe2, Search, Sparkles } from "lucide-react";
import { SectionHeading } from "@/components/public/public-page";
import { ShimmerButton } from "@/components/ui/shimmer-button";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const chapters = [
  {
    number: "01",
    label: "DISCOVER",
    title: "Start with the right question.",
    description: "We get clear on your goals, your audience, and what needs to work better before recommending a solution.",
    focus: "A clear brief and practical plan",
    icon: Sparkles,
    color: "blue",
  },
  {
    number: "02",
    label: "BUILD",
    title: "Make the idea work in the real world.",
    description: "We design and build the website or custom application around the people who will use it every day.",
    focus: "Websites and custom applications",
    icon: Globe2,
    color: "green",
  },
  {
    number: "03",
    label: "GROW",
    title: "Help the right people find you.",
    description: "SEO, local SEO, and digital marketing bring your business in front of the audience you want to reach.",
    focus: "Search visibility and digital marketing",
    icon: BarChart3,
    color: "amber",
  },
];

function JourneyVisual({ activeChapter }: { activeChapter: number }) {
  if (activeChapter === 0) {
    return (
      <div className="space-y-3">
        {[
          ["Understand the goal", "What should improve?"],
          ["Set the direction", "Choose a useful first step"],
          ["Agree the milestones", "Keep progress clear"],
        ].map(([title, detail], index) => (
          <div key={title} className="flex items-center gap-3 rounded-md border border-white/10 bg-white/[.06] p-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-emerald-300/10 text-emerald-300">{index === 0 ? <Sparkles size={15} /> : <Check size={15} />}</span>
            <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-white">{title}</span><span className="mt-0.5 block text-[10px] text-slate-400">{detail}</span></span>
            <span className="size-1.5 rounded-full bg-emerald-300" />
          </div>
        ))}
      </div>
    );
  }

  if (activeChapter === 1) {
    return (
      <div className="rounded-md border border-white/10 bg-white p-4 text-slate-800 shadow-xl shadow-black/10">
        <div className="flex items-center gap-1.5 border-b border-slate-100 pb-3"><span className="size-2 rounded-full bg-blue-500" /><span className="size-2 rounded-full bg-slate-200" /><span className="size-2 rounded-full bg-slate-200" /><span className="ml-auto h-2 w-16 rounded bg-slate-100" /></div>
        <div className="mt-4 grid grid-cols-[1fr_.8fr] gap-3">
          <div className="flex flex-col justify-center"><div className="h-3 w-4/5 rounded bg-slate-800" /><div className="mt-2 h-2 w-full rounded bg-slate-100" /><div className="mt-1.5 h-2 w-3/4 rounded bg-slate-100" /><div className="mt-4 h-6 w-20 rounded bg-blue-600" /></div>
          <div className="grid grid-cols-2 gap-2"><div className="rounded bg-blue-50" /><div className="rounded bg-emerald-50" /><div className="col-span-2 h-8 rounded bg-slate-50" /></div>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded bg-slate-50 px-3 py-2"><span className="size-2 rounded-full bg-emerald-400" /><span className="text-[10px] font-medium text-slate-500">Built around a real workflow</span></div>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-white/10 bg-white/[.06] p-4">
      <div className="flex items-center justify-between"><span className="text-xs font-semibold text-white">Visibility over time</span><span className="rounded border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-[9px] font-semibold text-emerald-200">MEASURE · IMPROVE</span></div>
      <div className="relative mt-5 flex h-32 items-end gap-2 border-b border-l border-white/15 px-3 pb-2 pl-4">
        <span className="absolute left-0 right-0 top-1/3 border-t border-dashed border-white/10" />
        <span className="absolute left-0 right-0 top-2/3 border-t border-dashed border-white/10" />
        {["h-7", "h-10", "h-9", "h-14", "h-16", "h-20", "h-24"].map((height, index) => <span key={index} className={"relative flex-1 rounded-t-sm " + (index === 6 ? "bg-gradient-to-t from-emerald-500 to-cyan-300" : "bg-white/20") + " " + height} />)}
        <span className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-md bg-emerald-300 text-slate-950"><Search size={16} /></span>
      </div>
      <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400"><span>Search visibility</span><span className="inline-flex items-center gap-1 text-emerald-300"><ArrowUpRight size={12} /> Steady progress</span></div>
    </div>
  );
}

export function HomepageScrollStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const chapter = chapters[activeChapter];
  const ChapterIcon = chapter.icon;

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const desktop = window.matchMedia("(min-width: 1024px)");
    let observer: IntersectionObserver | undefined;
    const observe = () => {
      observer?.disconnect();
      if (!desktop.matches || !("IntersectionObserver" in window)) return;
      const steps = Array.from(section.querySelectorAll<HTMLElement>("[data-journey-step]"));
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveChapter(steps.indexOf(entry.target as HTMLElement));
        }
      }, { rootMargin: `-${Math.floor(window.innerHeight * 0.45)}px 0px` });
      steps.forEach(step => observer!.observe(step));
    };
    observe();
    desktop.addEventListener("change", observe);
    window.addEventListener("resize", observe);
    return () => {
      observer?.disconnect();
      desktop.removeEventListener("change", observe);
      window.removeEventListener("resize", observe);
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    const visual = visualRef.current;
    if (!visual || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tween = visual.animate(
      [{ opacity: 0.65, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 450, easing: "ease-out" }
    );
    return () => {
      tween.cancel();
    };
  }, [activeChapter]);

  return (
    <section ref={sectionRef} className="relative isolate overflow-clip bg-slate-950 px-5 py-16 text-white sm:px-8 lg:px-10 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-0 -z-10 size-[34rem] rounded-full bg-blue-600/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-48 bottom-0 -z-10 size-[30rem] rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <SectionHeading
            eyebrow="A clear path from idea to growth"
            title="Good digital work moves one step at a time."
            description="Follow a business goal as it becomes a useful digital experience and a clearer path to growth."
            dark
          />
        </div>

        <div className="mt-10 hidden gap-12 lg:grid lg:grid-cols-[.95fr_1.05fr]">
          <div className="sticky top-24 h-fit self-start">
            <div className="relative overflow-hidden rounded-lg border border-white/10 bg-white/[.055] p-5 shadow-2xl shadow-black/20 backdrop-blur-sm sm:p-7">
              <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full bg-blue-400/10 blur-2xl" />
              <div className="relative flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Your project journey</p><p aria-live="polite" aria-atomic="true" className="mt-1 font-heading text-lg font-bold text-white">{chapter.label}</p></div>
                <span className="rounded-md border border-white/10 bg-white/[.06] px-2.5 py-1.5 font-mono text-[11px] text-slate-300">{chapter.number} <span className="text-slate-500">/ 03</span></span>
              </div>

              <div ref={visualRef} className="relative mt-5 min-h-[250px]">
                <div className="mb-4 flex items-center gap-2"><span className={"flex size-8 items-center justify-center rounded-md " + (chapter.color === "blue" ? "bg-blue-400/10 text-blue-300" : chapter.color === "green" ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-300")}><ChapterIcon size={16} /></span><span className="text-xs font-semibold text-slate-300">{chapter.focus}</span></div>
                <JourneyVisual activeChapter={activeChapter} />
              </div>

              <div className="relative mt-5 flex items-center gap-2 border-t border-white/10 pt-4" role="progressbar" aria-label="Project journey progress" aria-valuemin={1} aria-valuemax={chapters.length} aria-valuenow={activeChapter + 1}>
                {chapters.map((item, index) => <span key={item.number} aria-hidden="true" className={"h-1.5 flex-1 rounded-full transition-colors duration-300 " + (index <= activeChapter ? (chapter.color === "blue" ? "bg-blue-400" : chapter.color === "green" ? "bg-emerald-400" : "bg-amber-400") : "bg-white/10")} />)}
                <span className="ml-2 text-[10px] font-medium text-slate-400">Scroll to explore</span>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-2 text-[11px] text-slate-500"><ArrowDown size={13} /> The project view updates as each step enters the page.</p>
          </div>

          <div className="divide-y divide-white/10">
            {chapters.map((item) => {
              const Icon = item.icon;
              const isActive = item.number === chapter.number;
              return (
                <article key={item.number} data-journey-step className={"flex min-h-[62vh] flex-col justify-center border-l-2 py-10 pl-6 transition-colors duration-500 sm:pl-8 " + (isActive ? "border-emerald-300" : "border-white/10")}>
                  <div className="flex items-center gap-3">
                    <span className={"flex size-9 items-center justify-center rounded-md transition-colors duration-300 " + (isActive ? (item.color === "blue" ? "bg-blue-400/15 text-blue-300" : item.color === "green" ? "bg-emerald-400/15 text-emerald-300" : "bg-amber-400/15 text-amber-300") : "bg-white/[.06] text-slate-500")}><Icon size={17} /></span>
                    <span className={"text-[10px] font-bold tracking-[.18em] transition-colors duration-300 " + (isActive ? "text-emerald-300" : "text-slate-500")}>{item.number} · {item.label}</span>
                  </div>
                  <h3 className={"mt-5 max-w-lg font-heading text-3xl font-bold leading-tight transition-colors duration-300 sm:text-4xl " + (isActive ? "text-white" : "text-slate-400")}>{item.title}</h3>
                  <p className="mt-4 max-w-lg text-sm leading-7 text-slate-400 sm:text-base">{item.description}</p>
                  <p className="mt-5 text-xs font-semibold text-slate-300"><span className="mr-2 text-emerald-300">/</span>{item.focus}</p>
                </article>
              );
            })}
          </div>
        </div>

        <div className="mt-8 space-y-3 lg:hidden">
          {chapters.map((item, index) => {
            const Icon = item.icon;
            return (
              <article key={item.number} className="rounded-md border border-white/10 bg-white/[.045] p-5">
                <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-md bg-white/[.08] text-emerald-300"><Icon size={17} /></span><span className="text-[10px] font-bold tracking-[.16em] text-emerald-300">{item.number} · {item.label}</span></div>
                <h3 className="mt-4 font-heading text-xl font-bold leading-snug text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{item.description}</p>
                <p className="mt-4 text-xs font-semibold text-slate-300">{item.focus}</p>
                <div className="mt-5 rounded-md border border-white/10 bg-white/[.04] p-3"><JourneyVisual activeChapter={index} /></div>
              </article>
            );
          })}
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-sm leading-6 text-slate-400">Start with the service your business needs now. Add the next step when it makes sense.</p>
          <ShimmerButton href="/project-request" size="md" icon={<ArrowUpRight size={16} aria-hidden="true" />}>Tell us about your project</ShimmerButton>
        </div>
      </div>
    </section>
  );
}
