import Link from "next/link";
import { ArrowUpRight, FolderKanban, ShieldCheck } from "lucide-react";
import { brand } from "@/config/brand";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { CategoryDirectoryTable, CategoryTypeTabs } from "@/components/cms/category-directory-controls";
import { CmsServicesDirectory } from "@/components/cms/cms-services-directory";

const copy: Record<string, { description: string; highlights: string[] }> = {
  Projects: { description: "Follow project status, milestones, assigned work, and the latest updates shared with your role.", highlights: ["Project status and milestones", "Assigned team and responsibilities", "Recent notes and shared files"] },
  Tasks: { description: "Review the work assigned to you, understand priorities, and keep task progress up to date.", highlights: ["Priority and due date", "Project and owner context", "Status and review workflow"] },
  "Leads & Sales": { description: "Manage prospect records and coordinate the next steps in your sales pipeline.", highlights: ["Lead qualification", "Follow-up reminders", "Opportunity status"] },
  Clients: { description: "Review client records and the relationships or projects connected to your access level.", highlights: ["Client contact details", "Related projects", "Conversation history"] },
  Invoices: { description: "Review invoice details, payment status, and billing milestones for the permitted account.", highlights: ["Invoice status", "Due dates and payment history", "Downloadable billing records"] },
  "Time & Attendance": { description: "Review daily and monthly work time, attendance summaries, and submitted work logs.", highlights: ["Daily hours", "Monthly working days", "Time log review"] },
  "Services CMS": { description: "Manage public service descriptions, related media, packages, and service categories.", highlights: ["Service details and visibility", "Shared service categories", "Page order and metadata"] },
  "Products CMS": { description: "Manage public product listings, details, media, and product categories.", highlights: ["Product details and visibility", "Shared product categories", "Images and page metadata"] },
  "Tools CMS": { description: "Manage cards in the public tools directory and link each card to a utility hosted in a separate project.", highlights: ["Tool card name and category", "External destination URL", "Card image and visibility"] },
  "Blogs CMS": { description: "Draft, edit, and publish articles for the public insights section.", highlights: ["Article drafts and publishing", "Shared blog categories", "Author and search metadata"] },
  "Case Studies CMS": { description: "Manage approved client stories, project details, media, and publish status for the public portfolio.", highlights: ["Client-approved project stories", "Challenge, approach, and outcome", "Publish visibility and media"] },
  "Service Areas CMS": { description: "Manage verified locations and location-specific content for Local SEO pages.", highlights: ["Confirmed service locations", "Location-specific page content", "Publish visibility"] },
  Categories: { description: "Create and organize shared categories used by public Blogs, Services, Products, and the Tools directory.", highlights: ["Category name and URL slug", "Content type assignment", "Description and publish status"] },
  "Site Settings": { description: "Manage database-controlled site identity and shared defaults, including the site title, tagline, search metadata, and public contact links. Public page content remains managed in code.", highlights: ["Site title and tagline", "Default search title and description", "Public contact and social links"] },
};

const createActions: Record<string, { href: string; label: string }> = {
  Clients: { href: "/clients/invite", label: "Invite a client" },
  "Blogs CMS": { href: "/cms/blogs/new", label: "New blog post" },
  "Services CMS": { href: "/cms/services/new", label: "New service" },
  "Products CMS": { href: "/cms/products/new", label: "New product" },
  "Tools CMS": { href: "/cms/tools/new", label: "New tool card" },
  "Case Studies CMS": { href: "/cms/case-studies/new", label: "New case study" },
  "Service Areas CMS": { href: "/cms/service-areas/new", label: "New service area" },
  Categories: { href: "/cms/categories/new", label: "New category" },
};

const cmsDirectoryTitles = new Set(["Services CMS", "Products CMS", "Tools CMS", "Blogs CMS", "Case Studies CMS", "Service Areas CMS", "Categories"]);

export function DashboardModulePage({ title, description }: { title: string; description?: string }) {
  const createAction = createActions[title];
  const details = copy[title] ?? {
    description: `${title} is part of the role-based workspace. This area is prepared for its connected workflow and records.`,
    highlights: ["Role-aware workspace access", "Clear status and activity", "Connected records will appear here"],
  };
  if (title === "Clients" || title === "Time & attendance") {
    return <div className="workspace-directory-layout space-y-5">
      <WorkspacePageLayout
        icon={<FolderKanban size={18} />}
        title={title}
        description={description ?? details.description}
        headerAction={createAction && <Link href={createAction.href} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover">{createAction.label}<ArrowUpRight size={14} /></Link>}
        leftPanel={<div className="min-h-[520px]"><div className="flex items-center justify-between border-b border-slate-100 pb-4"><div><h3 className="text-sm font-bold text-slate-900">{title === "Clients" ? "Client directory" : "Attendance overview"}</h3><p className="mt-1 text-xs text-slate-500">{title === "Clients" ? "Client records connected to your access level." : "Daily and monthly work summaries for your team."}</p></div><span className="rounded-md bg-slate-100 px-3 py-2 text-[11px] font-semibold text-slate-500">Coming soon</span></div><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{details.highlights.map((highlight, index) => <div key={highlight} className="rounded-md border border-slate-100 bg-slate-50/80 p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">0{index + 1}</span><p className="mt-2 text-sm font-semibold leading-5 text-slate-700">{highlight}</p></div>)}</div><div className="mt-5 rounded-md border border-dashed border-blue-200 bg-blue-50/40 p-4"><p className="text-sm font-bold text-slate-800">Workspace data</p><p className="mt-1 text-xs leading-5 text-slate-500">Connected records and management actions will appear here as this section is implemented.</p></div></div>}
        rightPanel={<div className="flex min-h-[300px] flex-col justify-between gap-6"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Access</p><h3 className="mt-1 font-heading text-base font-bold text-slate-900">Role-aware workspace</h3><p className="mt-2 text-xs leading-5 text-slate-500">Information and actions in this area will follow each signed-in user’s permitted access.</p></div><div className="rounded-md bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p><p className="mt-1 text-sm font-bold text-slate-900">Preparing records</p></div></div>}
        rightPanelLabel={`${title} overview`}
      />
    </div>;
  }
  if (title === "Services CMS") return <CmsServicesDirectory />;
  if (cmsDirectoryTitles.has(title)) {
    return <div className="workspace-directory-layout space-y-5">
      <WorkspacePageLayout
        icon={<FolderKanban size={18}/>}
        title={title}
        description={description ?? details.description}
        headerAction={title !== "Categories" && createAction && <Link href={createAction.href} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover">{createAction.label}<ArrowUpRight size={14}/></Link>}
        leftPanel={title === "Categories" ? <div className="min-h-[520px]"><CategoryDirectoryTable /></div> : <div className="min-h-[520px]">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="text-sm font-bold text-slate-900">{`${title.replace(" CMS", "")} directory`}</h3><p className="mt-1 text-xs text-slate-500">Manage and organize your public website content.</p></div><span className="w-fit rounded-md bg-slate-100 px-3 py-2 text-[11px] font-semibold text-slate-500">Coming soon</span></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{details.highlights.map((highlight, index) => <div key={highlight} className="rounded-md border border-slate-100 bg-slate-50/80 p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">0{index + 1}</span><p className="mt-2 text-sm font-semibold leading-5 text-slate-700">{highlight}</p></div>)}</div>
          <div className="mt-5 rounded-md border border-dashed border-blue-200 bg-blue-50/40 p-4"><p className="text-sm font-bold text-slate-800">Content records</p><p className="mt-1 text-xs leading-5 text-slate-500">Database-backed records and editing controls will appear here when this section is connected.</p></div>
        </div>}
        rightPanel={title === "Categories" ? <div className="min-h-[520px]"><h2 className="text-sm font-bold text-slate-900">Categories type</h2><div className="mt-4"><CategoryTypeTabs /></div></div> : <div className="flex min-h-[300px] flex-col justify-between gap-6"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Content status</p><h3 className="mt-1 font-heading text-base font-bold text-slate-900">Public content</h3><p className="mt-2 text-xs leading-5 text-slate-500">This section manages content prepared for the public website.</p></div><div className="rounded-md bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p><p className="mt-1 text-sm font-bold text-slate-900">Preparing records</p></div></div>}
        rightPanelLabel={`${title} details`}
      />
    </div>;
  }
  return (
    <div className="space-y-6">
      <section className="rounded-md border border-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="max-w-2xl"><span className="inline-flex size-12 items-center justify-center rounded-md bg-blue-50 text-primary"><FolderKanban size={22} /></span><p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Workspace module</p><h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">{title}</h2><p className="mt-3 text-sm leading-6 text-slate-500">{description ?? details.description}</p></div>
          <div className="flex flex-wrap items-center gap-3"><span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"><ShieldCheck size={15} /> Role-aware workspace</span>{createAction && <Link href={createAction.href} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover">{createAction.label}<ArrowUpRight size={14} /></Link>}</div>
        </div>
        <div className="mt-7 grid gap-3 sm:grid-cols-3">{details.highlights.map((highlight, index) => <div key={highlight} className="rounded-md border border-slate-100 bg-slate-50/80 p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">0{index + 1}</span><p className="mt-2 text-sm font-semibold leading-5 text-slate-700">{highlight}</p></div>)}</div>
        {title === "Site Settings" && <div className="mt-7 space-y-4">
          <div><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Site identity</p><div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[{ label: "Site title", value: brand.name }, { label: "Tagline", value: "Digital services that help ambitious businesses build, connect, and grow." }].map((field) => <div key={field.label} className="rounded-md border border-border bg-white p-4"><p className="text-xs font-semibold text-slate-500">{field.label}</p><p className="mt-2 text-sm font-bold text-slate-900">{field.value}</p></div>)}
          </div></div>
          <div><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Shared defaults</p><div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[{ label: "Default SEO title and description", value: "Search metadata used when a page does not define its own." }, { label: "Public contact and social links", value: "Shared contact details and verified social profile URLs." }].map((field) => <div key={field.label} className="rounded-md border border-border bg-white p-4"><p className="text-xs font-semibold text-slate-500">{field.label}</p><p className="mt-2 text-sm leading-5 text-slate-700">{field.value}</p></div>)}
          </div></div>
          <p className="rounded-md border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">These are the planned database-controlled settings. Database storage and save actions are not connected in this project preview yet.</p>
        </div>}
        <div className="mt-6 flex flex-col justify-between gap-3 rounded-md border border-dashed border-blue-200 bg-blue-50/40 p-4 sm:flex-row sm:items-center sm:px-5"><div><p className="text-sm font-bold text-slate-800">{title === "Site Settings" ? "Database connection" : "Content management workspace"}</p><p className="mt-1 text-xs leading-5 text-slate-500">{title === "Site Settings" ? "Site settings will load and save through a database record when the data layer is connected." : "Database-backed records, editing, and publishing actions will be connected as the CMS is implemented."}</p></div><Link href="/dashboard" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-white px-4 text-xs font-bold text-primary shadow-sm ring-1 ring-blue-100 transition hover:bg-blue-50">Back to dashboard <ArrowUpRight size={14} /></Link></div>
      </section>
    </div>
  );
}
