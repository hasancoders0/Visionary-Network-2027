import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ShimmerButton } from "@/components/ui/shimmer-button";

const navigation = {
  Explore: [
    { href: "/services", label: "Services" },
    { href: "/products", label: "Products" },
    { href: "/tools", label: "Tools" },
    { href: "/blogs", label: "Insights" },
  ],
  Company: [
    { href: "/about", label: "About" },
    { href: "/team", label: "Team" },
    { href: "/case-studies", label: "Case studies" },
    { href: "/service-areas", label: "Service areas" },
    { href: "/contact", label: "Contact" },
    { href: "/faq", label: "FAQ" },
  ],
  Connect: [
    { href: "/project-request", label: "Start a project" },
    { href: "/login", label: "Client sign in" },
  ],
  Policies: [
    { href: "/privacy-policy", label: "Privacy policy" },
    { href: "/terms-and-conditions", label: "Terms and conditions" },
    { href: "/payment-policy", label: "Payment policy" },
  ],
};

export function SiteFooter() {
  return (
    <footer className="bg-gradient-to-br from-slate-950 via-[#071126] to-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-5 pb-7 pt-14 sm:px-8 lg:px-10 lg:pt-16">
        <div className="grid gap-x-10 gap-y-10 border-b border-white/10 pb-10 sm:grid-cols-2 xl:grid-cols-[1.5fr_repeat(4,minmax(0,1fr))] xl:gap-x-8">
          <div className="max-w-sm">
            <Link href="/" aria-label="Visionary Network home" className="inline-flex">
              <Image src="/assets/logo-light.svg" alt="Visionary Network" width={850} height={270} className="h-11 w-auto" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">Digital services that help ambitious businesses build, connect, and grow.</p>
            <ShimmerButton href="/project-request" size="sm" className="mt-5 whitespace-nowrap" icon={<ArrowUpRight size={15} aria-hidden="true" />}>Tell us about your project</ShimmerButton>
          </div>
          {Object.entries(navigation).map(([title, items]) => (
            <div key={title}>
              <h2 className="text-[11px] font-bold uppercase tracking-[.2em] text-slate-400">{title}</h2>
              <ul className="mt-5 space-y-3.5">
                {items.map((item) => (
                  <li key={item.href}><Link href={item.href} className="inline-flex text-sm font-medium text-slate-300 transition-colors hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/60">{item.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Visionary Network. All rights reserved.</p>
          <p>Thoughtful digital work, from first brief to launch.</p>
        </div>
      </div>
    </footer>
  );
}
