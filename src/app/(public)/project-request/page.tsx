import { ArrowDown, Check, ClipboardList, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { ProjectRequestForm } from "@/components/shared/project-request-form";

export const metadata = { title: "Start a project" };

const steps = [
  { icon: ClipboardList, title: "We review your brief", text: "Your goals and requirements are organized for the team." },
  { icon: MessageCircle, title: "We follow up", text: "We clarify details and learn what matters most." },
  { icon: Check, title: "We agree on a plan", text: "Scope, priorities, and next steps become clear." },
];

export default function ProjectRequestPage() {
  return (
    <main>
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-white via-[#F8FBFF] to-[#EFFAF7]">
        <div className="pointer-events-none absolute -left-40 top-8 -z-10 size-[28rem] rounded-full bg-blue-200/35 blur-3xl" />
        <div className="pointer-events-none absolute -right-28 top-0 -z-10 size-[26rem] rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-14 sm:px-8 sm:pb-16 sm:pt-20 lg:px-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3.5 py-2 text-xs font-bold uppercase tracking-[.16em] text-primary shadow-sm"><Sparkles size={14} className="text-success" /> Project request</p>
          <div className="mt-6 grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-start">
            <div className="lg:sticky lg:top-28">
              <h1 className="max-w-xl font-heading text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-5xl">Let’s make your next idea a clear plan.</h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-foreground-muted">Share a few details about your project. A useful first brief helps us understand your goals and prepare the right questions.</p>
              <a href="#request-form" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-primary">Go to the form <ArrowDown size={15} /></a>
              <div className="mt-9 rounded-md border border-white bg-white/80 p-5 shadow-sm">
                <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-emerald-600" /><h2 className="text-sm font-bold text-slate-900">What happens next</h2></div>
                <div className="mt-5 space-y-4">
                  {steps.map((step, index) => {
                    const Icon = step.icon;
                    return <div key={step.title} className="flex gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600"><Icon size={16} /></span><div><p className="text-xs font-bold text-slate-800"><span className="mr-1.5 text-primary">0{index + 1}</span>{step.title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{step.text}</p></div></div>;
                  })}
                </div>
              </div>
              <p className="mt-4 text-[11px] leading-5 text-slate-400">You can leave optional fields blank. Please do not include passwords or private account credentials.</p>
            </div>
            <div id="request-form"><ProjectRequestForm /></div>
          </div>
        </div>
      </section>
    </main>
  );
}
