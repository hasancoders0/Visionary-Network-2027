"use client";

import type { SiteSettingsView } from "@/lib/site/settings";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { ShimmerButton } from "@/components/ui/shimmer-button";

const links = [
  { href: "/services", label: "Services" },
  { href: "/case-studies", label: "Case studies" },
  { href: "/products", label: "Products" },
  { href: "/blogs", label: "Insights" },
];

export function SiteHeader({ settings }: { settings: SiteSettingsView }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      triggerRef.current?.focus();
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-[0_8px_24px_-24px_rgba(15,23,42,.55)] backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link href="/" aria-label={settings.siteTitle + " home"} className="shrink-0">
          <Image src={settings.logoUrl} unoptimized alt={settings.siteTitle} width={850} height={270} priority className="h-11 w-auto sm:h-12" />
        </Link>

        <nav aria-label="Main navigation" className="hidden h-full items-center gap-1 md:flex">
          {links.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={"group relative flex h-full items-center px-4 text-sm font-semibold transition-colors before:absolute before:inset-x-4 before:bottom-0 before:h-[2px] before:origin-left before:bg-gradient-to-r before:from-blue-600 before:to-emerald-400 before:transition-transform before:duration-300 before:content-[''] " + (active ? "text-primary before:scale-x-100" : "text-slate-600 before:scale-x-0 hover:text-primary hover:before:scale-x-100")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link href="/login" className="px-3 py-2 text-sm font-semibold text-slate-600 transition hover:text-primary">Sign in</Link>
          <ShimmerButton href="/project-request" size="sm" icon={<ArrowUpRight size={15} aria-hidden="true" />}>Start a project</ShimmerButton>
        </div>

        <button
          ref={triggerRef}
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="mobile-site-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-white text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 md:hidden"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

    </header>

      <div className={"fixed inset-0 z-[60] transition-[visibility] duration-300 motion-reduce:transition-none md:hidden " + (menuOpen ? "visible" : "invisible pointer-events-none")} aria-hidden={!menuOpen} inert={!menuOpen}>
        <button
          type="button"
          tabIndex={menuOpen ? 0 : -1}
          aria-label="Close navigation"
          onClick={closeMenu}
          className={"absolute inset-0 bg-slate-950/45 transition-opacity duration-300 motion-reduce:transition-none " + (menuOpen ? "opacity-100" : "opacity-0")}
        />
        <aside
          id="mobile-site-menu"
          role="dialog"
          aria-modal={menuOpen}
          aria-label="Site navigation"
          className={"absolute inset-y-0 right-0 flex w-[min(24rem,92vw)] flex-col border-l border-border bg-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none " + (menuOpen ? "translate-x-0" : "translate-x-full")}
        >
          <div className="flex h-[76px] items-center justify-between border-b border-border px-5">
            <Link href="/" onClick={closeMenu} aria-label={settings.siteTitle + " home"}>
              <Image src={settings.logoUrl} unoptimized alt={settings.siteTitle} width={850} height={270} className="h-10 w-auto" />
            </Link>
            <button ref={closeRef} type="button" onClick={closeMenu} aria-label="Close navigation" className="inline-flex size-10 items-center justify-center rounded-lg border border-border text-slate-600 hover:bg-slate-50">
              <X size={19} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-6">
            <p className="px-3 text-[11px] font-bold uppercase tracking-[.18em] text-slate-400">Explore</p>
            <nav aria-label="Mobile navigation" className="mt-3 space-y-1">
              {links.map((item, index) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    aria-current={active ? "page" : undefined}
                    className={"flex items-center justify-between rounded-lg px-4 py-4 text-base font-semibold transition " + (active ? "bg-blue-50 text-primary" : "text-slate-700 hover:bg-slate-50")}
                  >
                    <span className="flex items-center gap-3"><span className="text-xs font-bold text-slate-300">0{index + 1}</span>{item.label}</span>
                    <ArrowUpRight size={16} className={active ? "text-primary" : "text-slate-300"} />
                  </Link>
                );
              })}
            </nav>
            <div className="mt-7 rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-900">Already working with us?</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">Open your workspace to follow projects and updates.</p>
              <Link href="/login" onClick={closeMenu} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary">Client sign in <ArrowUpRight size={15} /></Link>
            </div>
          </div>
          <div className="border-t border-border p-5">
            <ShimmerButton href="/project-request" fullWidth icon={<ArrowUpRight size={16} aria-hidden="true" />}>Start a project</ShimmerButton>
            <p className="mt-3 text-center text-[11px] text-slate-400">Web · SEO · Digital growth</p>
          </div>
        </aside>
      </div>
    </>
  );
}
