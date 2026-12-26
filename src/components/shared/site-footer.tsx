import type { SiteSettingsView } from "@/lib/site/settings";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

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

export function SiteFooter({ settings }: { settings: SiteSettingsView }) {
  return (
    <footer className="bg-[#10253e] text-white">
      <div className="mx-auto max-w-7xl px-5 pb-7 pt-14 sm:px-8 lg:px-10 lg:pt-16">
        <div className="grid gap-x-10 gap-y-10 border-b border-white/10 pb-10 sm:grid-cols-2 xl:grid-cols-[1.5fr_repeat(4,minmax(0,1fr))] xl:gap-x-8">
          <div className="max-w-sm">
            <Link href="/" aria-label={settings.siteTitle + " home"} className="inline-flex">
              <Image src={settings.logoUrl === "/assets/logo.svg" ? "/assets/logo-light.svg" : settings.logoUrl} unoptimized alt={settings.siteTitle} width={850} height={270} className="h-11 w-auto" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">{settings.tagline}</p>
            <div className="mt-3 space-y-1 text-sm text-slate-300">{settings.publicContact.email && <p><a href={"mailto:" + settings.publicContact.email}>{settings.publicContact.email}</a></p>}{settings.publicContact.phone && <p><a href={"tel:" + settings.publicContact.phone}>{settings.publicContact.phone}</a></p>}{settings.publicContact.address && <p>{settings.publicContact.address}</p>}{settings.publicContact.whatsapp && <p>WhatsApp: {settings.publicContact.whatsapp}</p>}</div>
            <Link href="/project-request" className="mt-5 inline-flex h-10 items-center gap-2 border border-white/25 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-white/10">Tell us about your project <ArrowUpRight size={15} aria-hidden="true" /></Link>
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
          <p>© {new Date().getFullYear()} {settings.siteTitle}. All rights reserved.</p>
          <div className="flex flex-wrap gap-4">{Object.entries(settings.socialLinks).filter(([, url]) => Boolean(url)).map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" className="capitalize hover:text-white">{name}</a>)}</div>
        </div>
      </div>
    </footer>
  );
}
