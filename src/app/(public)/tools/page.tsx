import { ArrowRight, Check, Compass, FileSearch, Lightbulb, ListChecks, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { PublicPageHero, SectionHeading, ClosingCallout } from "@/components/public/public-page";
import { ProjectScopePlanner } from "@/components/project-requests/project-scope-planner";

export const metadata = { title: "Tools" };

function ToolVisual() {
  return (
    <div className="rounded-md border border-white bg-white p-5 shadow-2xl shadow-blue-950/10 sm:p-6">
      <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Planning toolkit</p><h2 className="mt-1 font-heading text-lg font-bold text-slate-900">Start with a clear question</h2></div><span className="flex size-11 items-center justify-center rounded-md bg-blue-50 text-primary"><Compass size={20} /></span></div>
      <div className="mt-5 space-y-3">
        {[
          { icon: Search, title: "What should improve?", text: "Visibility, workflow, or customer experience" },
          { icon: ListChecks, title: "What comes first?", text: "Choose a priority before adding more scope" },
          { icon: Lightbulb, title: "What will success look like?", text: "Make the outcome easy to understand" },
        ].map((item) => {
          const Icon = item.icon;
          return <div key={item.title} className="flex gap-3 rounded-md border border-slate-100 p-4"><span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600"><Icon size={17} /></span><div><p className="text-xs font-bold text-slate-800">{item.title}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">{item.text}</p></div></div>;
        })}
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-md bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700"><Sparkles size={15} /> Small steps make better briefs.</div>
    </div>
  );
}

export default function ToolsPage() {
  return (
    <main>
      <PublicPageHero eyebrow="Tools & resources" title="Make the next digital decision clearer." description="Use a simple scope planner to organize your priorities before you start a project conversation." visual={<ToolVisual />} />

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Try the planner" title="Turn a rough idea into a useful brief." description="Choose the areas you want help with. You can change your selections at any time." />
          <div className="mt-9"><ProjectScopePlanner /></div>
        </div>
      </section>

      <section className="border-y border-border bg-white px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.8fr_1.2fr]">
          <SectionHeading eyebrow="Before you start" title="A few useful questions." description="A little context can make your first conversation more productive." />
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              "Who do you want to reach?",
              "What should visitors or users be able to do?",
              "What is working well today?",
              "What would you like to improve first?",
            ].map((question, index) => (
              <div key={question} className="flex items-start gap-3 rounded-md border border-slate-100 bg-background p-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-white text-[10px] font-bold text-primary shadow-sm">0{index + 1}</span>
                <p className="text-sm font-semibold leading-6 text-slate-700">{question}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-2">
          <article className="rounded-md border border-border bg-gradient-to-br from-blue-50 to-white p-6 sm:p-8">
            <span className="flex size-12 items-center justify-center rounded-md bg-white text-primary shadow-sm"><FileSearch size={21} /></span>
            <h2 className="mt-6 font-heading text-xl font-bold text-slate-900">SEO readiness checklist</h2>
            <p className="mt-2 text-sm leading-6 text-foreground-muted">A guided checklist for reviewing page titles, useful content, mobile experience, and contact details.</p>
            <ul className="mt-5 space-y-2 text-xs font-medium text-slate-600">
              <li className="flex gap-2"><Check size={14} className="text-success" /> Clear page purpose and title</li>
              <li className="flex gap-2"><Check size={14} className="text-success" /> Helpful content for real visitors</li>
              <li className="flex gap-2"><Check size={14} className="text-success" /> Easy mobile navigation</li>
            </ul>
          </article>
          <article className="flex flex-col justify-between rounded-md bg-slate-950 p-6 text-white sm:p-8">
            <div><p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-300">Need a deeper review?</p><h2 className="mt-3 font-heading text-2xl font-extrabold">We can help you decide what to do next.</h2><p className="mt-3 max-w-md text-sm leading-6 text-slate-300">Share your website or project idea, and our team can help map the right starting point.</p></div>
            <Link href="/project-request" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-emerald-300 hover:text-emerald-200">Request a review <ArrowRight size={16} /></Link>
          </article>
        </div>
      </section>
      <ClosingCallout title="Have a question this planner can’t answer?" description="Tell us about the challenge and we’ll help you shape a practical next step." />
    </main>
  );
}
