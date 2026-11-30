"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bell, BriefcaseBusiness, CalendarDays, CheckSquare, ChevronDown, ChevronRight,
  Clock3, FileText, FolderKanban, LayoutDashboard, LogOut, Mail,
  MapPin, Menu, MessageCircle, Newspaper, Package, Search, Settings,
  Tags, TrendingUp, Users, WalletCards, Wrench, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DEMO_SESSION_KEY, type DemoRole } from "@/features/authentication/demo-accounts";

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[] };

const overview: NavItem = { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard };
const profileItem: NavItem = { href: "/profile", label: "My profile", icon: Users };
const apps = (includeEmail = true, includeFollowUps = true): NavGroup => ({
  label: "Apps",
  items: [
    { href: "/apps/calendar", label: "Calendar", icon: CalendarDays },
    { href: "/apps/chat", label: "Chat", icon: MessageCircle },
    ...(includeEmail ? [{ href: "/apps/email", label: "Email", icon: Mail }] : []),
    ...(includeFollowUps ? [{ href: "/apps/follow-ups", label: "Follow-ups", icon: Clock3 }] : []),
  ],
});

const siteManagement: NavGroup = {
  label: "Manage",
  items: [
    { href: "/cms/services", label: "Services", icon: Wrench },
    { href: "/cms/products", label: "Products", icon: Package },
    { href: "/cms/tools", label: "Tools", icon: Wrench },
    { href: "/cms/blogs", label: "Blogs", icon: Newspaper },
    { href: "/cms/case-studies", label: "Case studies", icon: BriefcaseBusiness },
    { href: "/cms/service-areas", label: "Service areas", icon: MapPin },
    { href: "/cms/team", label: "Team profiles", icon: Users },
    { href: "/cms/categories", label: "Categories", icon: Tags },
    { href: "/settings", label: "Site settings", icon: Settings },
  ],
};

const roleNavigation: Record<DemoRole, NavGroup[]> = {
  admin: [
    { label: "Workspace", items: [overview, { href: "/project-requests", label: "Project requests", icon: FileText }, { href: "/projects", label: "Projects", icon: FolderKanban }, { href: "/tasks", label: "Tasks", icon: CheckSquare }, { href: "/todo", label: "Personal todo", icon: CheckSquare }] },
    apps(),
    { label: "Business", items: [{ href: "/leads", label: "Leads", icon: TrendingUp }, { href: "/opportunities", label: "Opportunities", icon: BriefcaseBusiness }, { href: "/clients", label: "Clients", icon: Users }, { href: "/invoices", label: "Invoices", icon: WalletCards }, { href: "/time-tracker", label: "Time & attendance", icon: Clock3 }, { href: "/team-management", label: "Team management", icon: Users }] },
    siteManagement,
  ],
  employee: [
    { label: "Workspace", items: [overview, { href: "/projects", label: "My projects", icon: FolderKanban }, { href: "/tasks", label: "Assigned tasks", icon: CheckSquare }, { href: "/todo", label: "My todo", icon: CheckSquare }, { href: "/time-tracker", label: "Time & attendance", icon: Clock3 }] },
    apps(),
  ],
  salesperson: [
    { label: "Sales workspace", items: [overview, { href: "/leads", label: "My leads", icon: TrendingUp }, { href: "/opportunities", label: "Opportunities", icon: BriefcaseBusiness }, { href: "/clients", label: "My clients", icon: Users }, { href: "/projects", label: "Converted projects", icon: FolderKanban }, { href: "/todo", label: "Follow-up todo", icon: CheckSquare }, { href: "/time-tracker", label: "Time & attendance", icon: Clock3 }] },
    apps(),
  ],
  client: [
    { label: "My workspace", items: [overview, { href: "/projects", label: "My projects", icon: FolderKanban }, { href: "/tasks", label: "Tasks", icon: CheckSquare }, { href: "/todo", label: "My Todo", icon: CheckSquare }, { href: "/invoices", label: "Invoices & payments", icon: WalletCards }, { href: "/work-diary", label: "Work diary", icon: Clock3 }] },
    apps(false, false),
  ],
};

const roleDescriptions: Record<DemoRole, string> = {
  admin: "Agency operations and team oversight",
  employee: "Assigned delivery work and time tracking",
  salesperson: "Leads, opportunities, and client follow-ups",
  client: "Your projects, billing, and support",
};

const mobileRoutes: Record<DemoRole, string[]> = {
  admin: ["/dashboard", "/tasks", "/apps/chat", "/todo", "/profile"],
  employee: ["/dashboard", "/tasks", "/apps/chat", "/todo", "/profile"],
  salesperson: ["/dashboard", "/leads", "/apps/chat", "/todo", "/profile"],
  client: ["/dashboard", "/projects", "/invoices", "/work-diary", "/profile"],
};

type DashboardShellProps = { children: ReactNode };
type DemoUser = { name: string; label: string; jobTitle: string; role: DemoRole; email: string; personalEmail?: string; canManageSite: boolean };

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [demoUser, setDemoUser] = useState<DemoUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!stored) {
      router.replace("/login");
      return;
    }
    try {
      const parsed = JSON.parse(stored) as Partial<DemoUser> & { baseRole?: string };
      if (!parsed.name || !parsed.label || !parsed.role || !(parsed.role in roleNavigation)) throw new Error("Invalid demo session");
      const role = parsed.baseRole === "admin" ? "admin" : parsed.role as DemoRole;
      const canManageSite = parsed.canManageSite === true;
      const quickMenuRoutes = [...(role === "salesperson" ? ["/tasks"] : []), "/my-follow-ups"];
      const allowedRoutes = [...roleNavigation[role].flatMap((group) => group.items.map((item) => item.href)), ...quickMenuRoutes, ...(role === "employee" && canManageSite ? siteManagement.items.map((item) => item.href) : []), "/profile", ...(role === "admin" ? ["/settings"] : [])];
      const canOpen = allowedRoutes.some((route) => pathname === route || pathname.startsWith(route + "/"));
      const defaultTitles: Record<DemoRole, string> = { admin: "Founder & CEO", employee: "Developer", salesperson: "Business Development", client: "Client" };
      const defaultLabels: Record<DemoRole, string> = { admin: "Administrator", employee: "Employee", salesperson: "Salesperson", client: "Client" };
      const user = { name: parsed.name, label: parsed.baseRole === "admin" ? defaultLabels[role] : parsed.label, jobTitle: parsed.jobTitle || defaultTitles[role], role, email: parsed.email || "", personalEmail: parsed.personalEmail, canManageSite };
      setDemoUser(user);
      sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user));
      if (!canOpen) {
        setAuthChecked(false);
        router.replace("/dashboard");
        return;
      }
      setAuthChecked(true);
    } catch {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
      router.replace("/login");
    }
  }, [pathname, router]);

  useEffect(() => {
    const refreshProfile = () => {
      const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
      if (!stored) return;
      try {
        const parsed = JSON.parse(stored) as Partial<DemoUser>;
        if (!parsed.name || !parsed.label || !parsed.role || !(parsed.role in roleNavigation)) return;
        setDemoUser({ name: parsed.name, label: parsed.label, jobTitle: parsed.jobTitle || "Team member", role: parsed.role, email: parsed.email || "", personalEmail: parsed.personalEmail, canManageSite: parsed.canManageSite === true });
      } catch {
        return;
      }
    };
    window.addEventListener("visionary-profile-updated", refreshProfile);
    return () => window.removeEventListener("visionary-profile-updated", refreshProfile);
  }, []);

  useEffect(() => {
    if (!mobileOpen && !profileOpen) return;
    const priorOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
      if (event.key === "Escape") setProfileOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (profileOpen && event.target instanceof Element && !event.target.closest("[data-profile-menu]")) setProfileOpen(false);
    };
    if (mobileOpen) document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.body.style.overflow = priorOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [mobileOpen, profileOpen]);

  function signOut() {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    router.replace("/login");
  }

  if (!authChecked || !demoUser) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-50"><span className="size-8 animate-spin rounded-full border-2 border-primary border-r-transparent" role="status" aria-label="Loading workspace" /></div>;
  }

  const groups = demoUser.role === "employee" && demoUser.canManageSite ? [...roleNavigation.employee, siteManagement] : roleNavigation[demoUser.role];
  const allItems = groups.flatMap((group) => group.items);
  const quickNavItems = [...allItems, profileItem];
  const current = allItems.find((item) => item.href === pathname) ?? allItems.find((item) => pathname.startsWith(item.href + "/")) ?? overview;
  const quickItems = mobileRoutes[demoUser.role].map((href) => quickNavItems.find((item) => item.href === href)).filter((item): item is NavItem => Boolean(item));
  const initials = demoUser.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-border px-5">
        <Link href="/" aria-label="Visionary Network home"><Image src="/assets/logo.svg" alt="Visionary Network" width={850} height={270} className="h-10 w-auto" /></Link>
        <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close dashboard navigation" className="rounded-md p-2 text-slate-500 hover:bg-slate-50 lg:hidden"><X size={19} /></button>
      </div>
      <nav aria-label={`${demoUser.label} dashboard navigation`} className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {groups.map((group) => <div key={group.label}>
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">{group.label}</p>
          <div className="space-y-1">{group.items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-semibold transition ${active ? "bg-blue-50 text-primary" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
              <Icon size={17} strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" /> <span className="flex-1">{item.label}</span>{active && <ChevronRight size={14} />}
            </Link>;
          })}</div>
        </div>)}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-20 lg:pb-0">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] border-r border-border bg-white lg:block">{sidebar}</aside>
      {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><button type="button" aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-slate-950/45" /><aside className="relative h-full w-[min(21rem,88vw)] shadow-2xl">{sidebar}</aside></div>}
      <div className="min-h-screen lg:pl-[272px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open dashboard navigation" className="rounded-md border border-border p-2.5 text-slate-600 lg:hidden"><Menu size={19} /></button>
            <div className="min-w-0"><p className="hidden text-[10px] font-bold uppercase tracking-[.16em] text-slate-400 sm:block">{demoUser.label} workspace</p><h1 className="truncate font-heading text-base font-bold text-slate-900">{current.label}</h1></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <p className="hidden max-w-56 truncate text-right text-xs text-slate-500 xl:block">{roleDescriptions[demoUser.role]}</p>
            <button type="button" aria-label="Search" className="hidden items-center gap-2 rounded-md border border-border bg-slate-50 px-3 py-2 text-xs text-slate-500 transition hover:border-primary/40 sm:flex"><Search size={15} /> Search <kbd className="rounded border border-border bg-white px-1.5 py-0.5 text-[10px]">Ctrl K</kbd></button>
            <button type="button" aria-label="Notifications" className="relative rounded-md border border-border p-2.5 text-slate-600 hover:bg-slate-50"><Bell size={18} /><span className="absolute right-2 top-2 size-1.5 rounded-full bg-danger ring-2 ring-white" /></button>
            <div className="relative" data-profile-menu>
              <button type="button" aria-haspopup="menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2 rounded-md border border-border bg-white p-1.5 pr-2.5 text-left transition hover:border-slate-300 hover:bg-slate-50 sm:gap-2.5 sm:pr-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-blue-100 to-emerald-100 text-xs font-extrabold text-primary ring-1 ring-blue-100">{initials}</span>
                <span className="hidden min-w-0 sm:block"><span className="block max-w-28 truncate text-xs font-bold text-slate-800">{demoUser.name}</span><span className="mt-0.5 block max-w-28 truncate text-[10px] text-slate-500">{demoUser.jobTitle}</span></span>
                <ChevronDown size={14} className={`hidden text-slate-400 transition sm:block ${profileOpen ? "rotate-180" : ""}`} />
              </button>
              {profileOpen && <div role="menu" aria-label="Profile menu" className="absolute right-0 top-[calc(100%+10px)] z-50 max-h-[calc(100vh-88px)] w-60 overflow-y-auto rounded-md border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-950/10">
                <div className="border-b border-slate-100 px-3 py-3"><p className="truncate text-sm font-bold text-slate-900">{demoUser.name}</p><p className="mt-0.5 truncate text-xs text-slate-500">{demoUser.jobTitle}</p><span className="mt-2 inline-flex rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-primary">{demoUser.label}</span></div>
                <Link role="menuitem" href="/profile" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><Users size={16} className="text-slate-400" />Profile</Link>
                <Link role="menuitem" href="/apps/chat" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><MessageCircle size={16} className="text-slate-400" />Messages</Link>
                <Link role="menuitem" href="/tasks" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><CheckSquare size={16} className="text-slate-400" />Taskboard</Link>
                <Link role="menuitem" href="/my-follow-ups" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><Clock3 size={16} className="text-slate-400" />My Follow-ups</Link>
                <Link role="menuitem" href="/apps/chat?view=team" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><Users size={16} className="text-slate-400" />Ask team</Link>
                <div className="my-1 border-t border-slate-100" />
                <button role="menuitem" type="button" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"><LogOut size={16} />Logout</button>
              </div>}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] p-4 pb-8 sm:p-7 lg:p-9 lg:pb-9">{children}</main>
      </div>
      <nav aria-label="Quick dashboard navigation" className="fixed inset-x-0 bottom-0 z-40 grid border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-8px_30px_-18px_rgba(15,23,42,.28)] backdrop-blur lg:hidden" style={{ gridTemplateColumns: `repeat(${quickItems.length}, minmax(0, 1fr))` }}>
        {quickItems.map((item) => { const Icon = item.icon; const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")); return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-[9px] font-semibold ${active ? "text-primary" : "text-slate-500"}`}><Icon size={18} /><span className="w-full truncate text-center">{item.label}</span></Link>; })}
      </nav>
    </div>
  );
}
