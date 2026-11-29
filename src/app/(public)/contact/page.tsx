import Link from "next/link";
import { ArrowUpRight, BriefcaseBusiness, MessageCircle } from "lucide-react";
import { PublicContentHero } from "@/components/shared/public-content-pages";

export const metadata = { title: "Contact" };

const waysToConnect = [
  { icon: BriefcaseBusiness, title: "Planning a project?", text: "Share your goals, timeline, and the kind of help you are looking for. We’ll use your brief to prepare a useful first conversation.", href: "/project-request", action: "Start a project request" },
  { icon: MessageCircle, title: "Already a client?", text: "Sign in to your workspace to follow project updates and continue conversations connected to your work.", href: "/login", action: "Open client sign in" },
];

export default function ContactPage() {
  return (
    <main>
      <PublicContentHero eyebrow="Contact" title="Let’s talk about what you want to move forward." description="Choose the path that best fits your question. New project enquiries and existing client updates each have a clear place to start." />
      <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          {waysToConnect.map(({ icon: Icon, title, text, href, action }) => <article key={title} className="flex flex-col rounded-md border border-border bg-white p-6 shadow-sm sm:p-8"><span className="flex size-11 items-center justify-center rounded-md bg-blue-50 text-primary"><Icon size={20} /></span><h2 className="mt-5 font-heading text-xl font-bold text-slate-950">{title}</h2><p className="mt-3 flex-1 text-sm leading-6 text-foreground-muted">{text}</p><Link href={href} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-primary">{action}<ArrowUpRight size={15} /></Link></article>)}
        </div>
        <p className="mx-auto mt-6 max-w-5xl text-xs leading-5 text-slate-500">For general questions about a possible engagement, use the project request form and select “Not sure yet” if you are still deciding what kind of help you need.</p>
      </section>
    </main>
  );
}
