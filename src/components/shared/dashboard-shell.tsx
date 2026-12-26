"use client";
import { activateDashboardCache, clearDashboardCache } from "@/features/dashboard/dashboard-cache";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bell, BriefcaseBusiness, CalendarDays, CheckSquare, ChevronsUpDown, ChevronRight, Database,
  Clock3, Puzzle, FileText, FolderKanban, LayoutDashboard, LogOut, Mail,
  Image as ImageIcon, ListTodo, MapPin, Menu, MessageCircle, Newspaper, Package, PanelLeftClose, PanelLeftOpen, Search, Settings,
  Tags, TrendingUp, Users, WalletCards, Wrench, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DashboardBreadcrumbs } from "@/components/shared/dashboard-breadcrumbs";
import { DEMO_SESSION_KEY, type DemoRole } from "@/features/authentication/demo-accounts";
import { getMemberInitials } from "@/features/team/member-initials";
import { loadTeamMembers } from "@/features/team/team-preview-store";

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
    { label: "Workspace", items: [overview, { href: "/inquiries", label: "Inquiries", icon: FileText }, { href: "/projects", label: "Projects", icon: FolderKanban }, { href: "/tasks", label: "Tasks", icon: CheckSquare }, { href: "/todo", label: "My Todo", icon: ListTodo }] },
    apps(),
    { label: "Business", items: [{ href: "/leads", label: "Leads", icon: TrendingUp }, { href: "/opportunities", label: "Opportunities", icon: BriefcaseBusiness }, { href: "/clients", label: "Clients", icon: Users }, { href: "/invoices", label: "Invoices", icon: WalletCards }, { href: "/time-tracker", label: "Time & attendance", icon: Clock3 }, { href: "/team-management", label: "Team management", icon: Users }] },
    siteManagement,
    { label: "System", items: [{ href: "/media", label: "Media", icon: ImageIcon }, { href: "/database", label: "Database", icon: Database }, { href: "/system-settings", label: "System Settings", icon: Settings }, { href: "/cron", label: "Cron", icon: Clock3 }] },
  ],
  employee: [
    { label: "Workspace", items: [overview, { href: "/projects", label: "My Projects", icon: FolderKanban }, { href: "/tasks", label: "My Tasks", icon: CheckSquare }, { href: "/todo", label: "My Todo", icon: ListTodo }, { href: "/my-activities", label: "My Activities", icon: Clock3 }] },
    apps(true, false),
  ],
  salesperson: [
    { label: "Sales workspace", items: [overview, { href: "/inquiries", label: "Inquiries", icon: FileText }, { href: "/leads", label: "My Leads", icon: TrendingUp }, { href: "/todo", label: "My Todo", icon: ListTodo }, { href: "/projects", label: "My Projects", icon: FolderKanban }, { href: "/tasks", label: "My Tasks", icon: CheckSquare }, { href: "/my-follow-ups", label: "My Follow-ups", icon: Clock3 }, { href: "/opportunities", label: "My Opportunities", icon: BriefcaseBusiness }, { href: "/my-won-projects", label: "My Won Projects", icon: FolderKanban }, { href: "/my-activities", label: "My Activities", icon: Clock3 }] },
    apps(true, false),
  ],
  client: [
    { label: "My workspace", items: [overview, { href: "/projects", label: "My Projects", icon: FolderKanban }, { href: "/todo", label: "My Todos", icon: ListTodo }, { href: "/shared-invoices", label: "Invoices", icon: WalletCards }] },
    apps(false, false),
  ],
};

const mobileRoutes: Record<DemoRole, string[]> = {
  admin: ["/dashboard", "/tasks", "/apps/chat", "/todo", "/profile"],
  employee: ["/dashboard", "/tasks", "/apps/chat", "/todo", "/profile"],
  salesperson: ["/dashboard", "/inquiries", "/projects", "/tasks", "/todo", "/profile"],
  client: ["/dashboard", "/projects", "/todo", "/shared-invoices", "/apps/calendar", "/apps/chat"],
};

type DashboardShellProps = { children: ReactNode };
type DemoUser = { name: string; label: string; jobTitle: string; role: DemoRole; email: string; personalEmail?: string; image?: string | null; canManageSite: boolean };

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const sessionCheck = useRef<{ at: number; user: { role: string; email: string; name: string; image: string | null; title: string | null; canManageSite: boolean } } | null>(null);
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [demoUser, setDemoUser] = useState<DemoUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [newInquiryCount, setNewInquiryCount] = useState(0);

  useEffect(() => {
    if (!authChecked || demoUser?.role !== "admin") return;
    let active = true;
    async function refresh() {
      try {
        const response = await fetch("/api/inquiries?count=new", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json() as { count: number };
        if (active) setNewInquiryCount(data.count);
      } catch { /* Keep the last known count while offline. */ }
    }
    void refresh();
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [authChecked, demoUser?.role, pathname]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSidebarCollapsed(window.localStorage.getItem("visionary-sidebar-collapsed") === "true"), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function verifySession() {
      try {
      let result = sessionCheck.current && Date.now() - sessionCheck.current.at < 15000 ? { user: sessionCheck.current.user } : null;
      if (!result) {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        const fresh = await response.json() as { user?: NonNullable<typeof sessionCheck.current>["user"] | null };
        if (!response.ok || !fresh.user) throw new Error("No server session");
        result = { user: fresh.user };
        if (!cancelled) sessionCheck.current = { at: Date.now(), user: fresh.user };
      }
      const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
      if (!stored) throw new Error("No workspace session");
      const parsed = JSON.parse(stored) as Partial<DemoUser> & { baseRole?: string };
      if (!parsed.name || !parsed.label || !parsed.role || !(parsed.role in roleNavigation)) throw new Error("Invalid demo session");
      if (parsed.email?.toLowerCase() !== result.user.email.toLowerCase() || parsed.role !== result.user.role.toLowerCase()) throw new Error("Session mismatch");
      const role = parsed.baseRole === "admin" ? "admin" : parsed.role as DemoRole;
      const account = loadTeamMembers().find((member) => !member.removedAt && member.email.toLowerCase() === (parsed.email || "").toLowerCase());
      if (account && account.status !== "Active") {
        sessionStorage.removeItem(DEMO_SESSION_KEY);
        router.replace("/login");
        return;
      }
      const canManageSite = result.user.canManageSite;
      const quickMenuRoutes = role === "admin" ? ["/my-taskboard", "/my-follow-ups"] : role === "salesperson" ? ["/my-follow-ups"] : [];
      const allowedRoutes = [...roleNavigation[role].flatMap((group) => group.items.map((item) => item.href)), ...quickMenuRoutes, ...(role === "employee" && canManageSite ? siteManagement.items.map((item) => item.href) : []), "/profile", ...(role === "admin" ? ["/settings"] : [])];
      const canOpen = allowedRoutes.some((route) => pathname === route || pathname.startsWith(route + "/"));
      const defaultTitles: Record<DemoRole, string> = { admin: "Founder & CEO", employee: "Developer", salesperson: "Business Development", client: "Client" };
      const defaultLabels: Record<DemoRole, string> = { admin: "Administrator", employee: "Employee", salesperson: "Salesperson", client: "Client" };
      const user = { name: result.user.name || parsed.name, label: parsed.baseRole === "admin" ? defaultLabels[role] : parsed.label, jobTitle: result.user.title || defaultTitles[role], role, email: result.user.email, image: result.user.image ?? parsed.image ?? null, personalEmail: parsed.personalEmail, canManageSite };
      if (cancelled) return;
      activateDashboardCache(result.user.email, role);
      setDemoUser(user);
      sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user));
      if (!canOpen) {
        setAuthChecked(false);
        router.replace("/dashboard");
        return;
      }
      setAuthChecked(true);
      } catch {
        if (cancelled) return;
        clearDashboardCache();
        sessionCheck.current = null;
        sessionStorage.removeItem(DEMO_SESSION_KEY);
        router.replace("/login");
      }
    }
    void verifySession();
    return () => { cancelled = true; };
  }, [pathname, router]);

  useEffect(() => {
    const enforceAccountStatus = () => {
      const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
      if (!stored) return;
      try {
        const parsed = JSON.parse(stored) as Partial<DemoUser>;
        const account = loadTeamMembers().find((member) => !member.removedAt && member.email.toLowerCase() === (parsed.email || "").toLowerCase());
        if (account && account.status !== "Active") {
          sessionStorage.removeItem(DEMO_SESSION_KEY);
          router.replace("/login");
        }
      } catch {
        return;
      }
    };
    window.addEventListener("storage", enforceAccountStatus);
    window.addEventListener("visionary-account-updated", enforceAccountStatus);
    return () => {
      window.removeEventListener("storage", enforceAccountStatus);
      window.removeEventListener("visionary-account-updated", enforceAccountStatus);
    };
  }, [router]);

  useEffect(() => {
    const refreshProfile = () => {
      const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
      if (!stored) return;
      try {
        const parsed = JSON.parse(stored) as Partial<DemoUser>;
        if (!parsed.name || !parsed.label || !parsed.role || !(parsed.role in roleNavigation)) return;
        setDemoUser({ name: parsed.name, label: parsed.label, jobTitle: parsed.jobTitle || "Team member", role: parsed.role, email: parsed.email || "", image: parsed.image ?? null, personalEmail: parsed.personalEmail, canManageSite: parsed.canManageSite === true });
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

  async function signOut() {
    clearDashboardCache();
    sessionCheck.current = null;
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    window.location.replace("/login");
  }

  function toggleSidebar() {
    const nextCollapsed = !sidebarCollapsed;
    setSidebarCollapsed(nextCollapsed);
    window.localStorage.setItem("visionary-sidebar-collapsed", String(nextCollapsed));
  }

  if (!authChecked || !demoUser) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-50"><span className="size-8 animate-spin rounded-full border-2 border-primary border-r-transparent" role="status" aria-label="Loading workspace" /></div>;
  }

  const groups = demoUser.role === "employee" && demoUser.canManageSite ? [...roleNavigation.employee, siteManagement] : roleNavigation[demoUser.role];
  const allItems = groups.flatMap((group) => group.items);
  const quickNavItems = [...allItems, profileItem];
  const quickItems = mobileRoutes[demoUser.role].map((href) => quickNavItems.find((item) => item.href === href)).filter((item): item is NavItem => Boolean(item));
  const initials = getMemberInitials(demoUser.name);

  const renderSidebar = (isMobile = false) => {
    const collapsed = sidebarCollapsed && !isMobile;
    return (
      <div className="flex h-full min-h-0 flex-col bg-white">
        <div className={`flex h-[76px] shrink-0 items-center border-b border-border ${collapsed ? "justify-center px-1" : "justify-between px-5"}`}>
          <Link href="/" aria-label="Visionary Network home" className="shrink-0">
            <Image src={collapsed ? "/assets/favicon.svg" : "/assets/logo.svg"} alt="Visionary Network" width={collapsed ? 64 : 850} height={collapsed ? 64 : 270} className={collapsed ? "size-8" : "h-10 w-auto"} />
          </Link>
          <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close dashboard navigation" className="rounded-md p-2 text-slate-500 hover:bg-slate-50 lg:hidden"><X size={19} /></button>
        </div>
        <nav aria-label={`${demoUser.label} dashboard navigation`} className={`dashboard-sidebar-scroll min-h-0 flex-1 overflow-y-auto ${collapsed ? "space-y-3 px-2 py-4" : "space-y-5 px-3 py-5"}`}>
          {groups.map((group, groupIndex) => <div key={group.label}>
            {collapsed ? groupIndex > 0 && <div className="mx-auto mb-3 h-px w-8 bg-slate-100" /> : <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">{group.label}</p>}
            <div className="space-y-1">{group.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
              return <Link key={item.href} href={item.href} prefetch={true} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} aria-label={collapsed ? item.label : undefined} title={collapsed ? item.label : undefined} className={`flex items-center rounded-md py-2.5 text-[13px] font-semibold transition ${collapsed ? "justify-center px-2" : "gap-3 px-3"} ${active ? "bg-blue-50 text-primary" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
                <Icon size={17} strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" /> <span className={collapsed ? "sr-only" : "flex-1"}>{item.label}</span>{active && !collapsed && <ChevronRight size={14} />}
              </Link>;
            })}</div>
          </div>)}
        </nav>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 lg:pb-0">
      <aside className={`fixed inset-y-0 left-0 z-30 hidden border-r border-border bg-white transition-[width] duration-200 lg:block ${sidebarCollapsed ? "w-[76px]" : "w-[272px]"}`}>{renderSidebar()}</aside>
      {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><button type="button" aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-slate-950/45" /><aside className="relative h-full w-[min(21rem,88vw)] shadow-2xl">{renderSidebar(true)}</aside></div>}
      <div className={`min-h-screen transition-[padding] duration-200 ${sidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-[272px]"}`}>
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open dashboard navigation" className="rounded-md border border-border p-2.5 text-slate-600 lg:hidden"><Menu size={19} /></button>
            <button type="button" onClick={toggleSidebar} aria-label={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"} aria-pressed={sidebarCollapsed} title={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"} className="hidden size-10 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 lg:inline-flex">{sidebarCollapsed ? <PanelLeftOpen size={20} strokeWidth={2} /> : <PanelLeftClose size={20} strokeWidth={2} />}</button>
            <button type="button" aria-label="Search" className="hidden items-center gap-2 rounded-md border border-border bg-slate-50 px-3 py-2.5 text-xs text-slate-500 transition hover:border-primary/40 sm:flex"><Search size={15} /> Search <kbd className="rounded border border-border bg-white px-1.5 py-0.5 text-[10px]">Ctrl K</kbd></button>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {demoUser.role === "admin" && <Link href="/inquiries?status=New" aria-label={`Notifications, ${newInquiryCount} new inquiries`} className="relative rounded-md border border-border p-2.5 text-slate-600 hover:bg-slate-50"><Bell size={18} />{newInquiryCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold text-white ring-2 ring-white">{newInquiryCount > 99 ? "99+" : newInquiryCount}</span>}</Link>}
            <div className="relative" data-profile-menu>
              <button type="button" aria-haspopup="menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2 rounded-md border border-border bg-white p-1.5 pr-2.5 text-left transition hover:border-slate-300 hover:bg-slate-50 sm:gap-2.5 sm:pr-3">
                <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-700 text-xs font-extrabold text-white">{demoUser.image ? <Image src={demoUser.image} alt="" fill unoptimized className="object-cover" /> : initials}</span>
                <span className="hidden min-w-0 sm:block"><span className="block max-w-28 truncate text-xs font-bold text-slate-800">{demoUser.name}</span><span className="mt-0.5 block max-w-28 truncate text-[10px] text-slate-500">{demoUser.jobTitle}</span></span>
                <span className={`hidden size-7 shrink-0 items-center justify-center rounded-md transition sm:inline-flex ${profileOpen ? "bg-blue-50 text-primary" : "bg-slate-100 text-slate-500"}`} aria-hidden="true">
                  <ChevronsUpDown size={16} strokeWidth={1.8}/>
                </span>
              </button>
              {profileOpen && <div role="menu" aria-label="Profile menu" className="absolute right-0 top-[calc(100%+10px)] z-50 max-h-[calc(100vh-88px)] w-60 overflow-y-auto rounded-md border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-950/10">
                <div className="border-b border-slate-100 px-3 py-3"><p className="truncate text-sm font-bold text-slate-900">{demoUser.name}</p><p className="mt-0.5 truncate text-xs text-slate-500">{demoUser.jobTitle}</p><span className="mt-2 inline-flex rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-primary">{demoUser.label}</span></div>
                <Link role="menuitem" href="/profile" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><Users size={16} className="text-slate-400" />Profile</Link>
                {demoUser.role !== "client" && <Link role="menuitem" href={demoUser.role === "admin" ? "/my-taskboard" : "/tasks"} onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><CheckSquare size={16} className="text-slate-400" />My Taskboard</Link>}
                {(demoUser.role === "salesperson" || demoUser.role === "admin") && <Link role="menuitem" href="/my-follow-ups" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><Clock3 size={16} className="text-slate-400" />My Follow-ups</Link>}
                {demoUser.role !== "client" && <><Link role="menuitem" href="/apps/chat?view=team" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><Users size={16} className="text-slate-400" />Ask Team</Link>
                <Link role="menuitem" href="/time-tracker-extension" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><Puzzle size={16} className="text-slate-400" />Time Tracker</Link></>}
                <div className="my-1 border-t border-slate-100" />
                <button role="menuitem" type="button" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"><LogOut size={16} />Logout</button>
              </div>}
            </div>
          </div>
        </header>
        <main className="dashboard-main mx-auto max-w-[1500px] p-4 pb-8 sm:p-7 lg:p-9 lg:pb-9">
          <DashboardBreadcrumbs pathname={pathname} links={[
            ...(demoUser ? roleNavigation[demoUser.role].flatMap((group) => group.items) : []),
            ...siteManagement.items,
            { href: "/profile", label: "Profile" },
            { href: "/work-diary", label: "Work diary" },
            { href: "/my-follow-ups", label: "My follow-ups" },
          ]} />
          {children}
        </main>
      </div>
      <nav aria-label="Quick dashboard navigation" className="fixed inset-x-0 bottom-0 z-40 grid border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-8px_30px_-18px_rgba(15,23,42,.28)] backdrop-blur lg:hidden" style={{ gridTemplateColumns: `repeat(${quickItems.length}, minmax(0, 1fr))` }}>
        {quickItems.map((item) => { const Icon = item.icon; const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")); return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-[9px] font-semibold ${active ? "text-primary" : "text-slate-500"}`}><Icon size={18} /><span className="w-full truncate text-center">{item.label}</span></Link>; })}
      </nav>
    </div>
  );
}

