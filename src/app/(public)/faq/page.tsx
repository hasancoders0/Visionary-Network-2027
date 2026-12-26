import { publicMetadata } from "@/lib/seo/public-seo";
import Link from "next/link";
import { ArrowRight, CircleHelp } from "lucide-react";
import { PublicContentHero } from "@/components/public/public-content-pages";

export async function generateMetadata() { return publicMetadata({ path: "/faq", title: "Frequently Asked Questions", description: "Find answers to common questions about our services, projects and process." }); }

const questions = [
  { q: "What services can I request?", a: "We work on custom web applications, website development, SEO, local SEO, and digital marketing. We can help you decide which area is the best starting point." },
  { q: "How does a project begin?", a: "Share a short brief through the project request form. We review your goals, clarify open questions, and prepare a proposed scope and next steps for discussion." },
  { q: "Can I request just one service?", a: "Yes. A project can focus on one priority. Related services can be included when they support the agreed goal." },
  { q: "How long will my project take?", a: "Timing depends on the work, scope, and review process. The expected schedule is discussed and agreed as part of the project plan." },
  { q: "How will I follow progress?", a: "Project updates and client workspace access are provided according to the agreed workflow. Your team will clarify how reviews and approvals work at kickoff." },
  { q: "How are payments handled?", a: "Payment terms are set out in the project proposal and invoice. See the payment policy for the general approach." },
  { q: "Do you work with local businesses?", a: "Local SEO is one of our services. The service-area page will list locations once coverage has been confirmed." },
];

export default function FAQPage() {
  return (
    <main>
      <PublicContentHero eyebrow="Frequently asked questions" title="A few helpful answers before you begin." description="Learn how our services, project process, and client workflow fit together. If your question is not covered, send us a brief note." />
      <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-4xl space-y-3">
          {questions.map(({ q, a }) => <details key={q} className="group rounded-md border border-border bg-white p-5 open:border-blue-200 open:shadow-sm sm:p-6"><summary className="flex cursor-pointer list-none items-start gap-3 font-heading text-base font-bold text-slate-950 marker:hidden"><CircleHelp size={18} className="mt-0.5 shrink-0 text-primary" /><span className="flex-1">{q}</span><span aria-hidden="true" className="text-xl leading-none text-primary transition-transform group-open:rotate-45">+</span></summary><p className="ml-[30px] mt-3 max-w-3xl text-sm leading-6 text-foreground-muted">{a}</p></details>)}
        </div>
        <div className="mx-auto mt-8 max-w-4xl"><Link href="/payment-policy" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">Read the payment policy<ArrowRight size={15} /></Link></div>
      </section>
    </main>
  );
}
