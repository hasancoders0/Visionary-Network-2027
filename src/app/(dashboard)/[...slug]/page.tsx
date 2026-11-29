import { notFound } from "next/navigation";
import { DashboardModulePage } from "@/components/shared/dashboard-module-page";

const modules: Record<string, { title: string; description: string }> = {
  "project-requests": { title: "Project Requests", description: "Review incoming project briefs, requirements, budgets, and attachments before qualifying them as a lead or project." },
  "apps/calendar": { title: "Calendar", description: "Coordinate project deadlines, client meetings, and sales follow-ups in one shared calendar." },
  "apps/chat": { title: "Chat", description: "Keep project conversations, direct messages, and shared files connected to the right workspace." },
  "apps/email": { title: "Email Hub", description: "Organize client email activity and proposal communication alongside your workspace." },
  todo: { title: "Personal Todo", description: "Plan private daily tasks, reminders, and follow-ups tied to your own account." },
  opportunities: { title: "Opportunities", description: "Move qualified deals through discovery, proposal, negotiation, and close stages." },
  "cms/services": { title: "Services CMS", description: "Manage the public service pages, packages, and published service details." },
  "cms/products": { title: "Products CMS", description: "Manage public product listings, product details, and related media." },
  "cms/tools": { title: "Tools CMS", description: "Manage the free tools and utilities available to website visitors." },
  "cms/blogs": { title: "Blogs CMS", description: "Draft, edit, and publish articles for the public insights section." },
  "cms/case-studies": { title: "Case Studies CMS", description: "Manage approved client stories, project details, media, and publish status for the public portfolio." },
  "cms/service-areas": { title: "Service Areas CMS", description: "Manage verified locations and the location-specific content used by the Local SEO pages." },
  "cms/team": { title: "Team Profiles CMS", description: "Manage published team introductions, roles, profile images, and display order." },
  "cms/categories": { title: "Categories", description: "Create and organize shared categories for public Blogs, Services, and Products, including each category’s name, slug, description, and content type." },
  "team-management": { title: "Team Management", description: "Manage team members, role assignments, and agency attendance operations." },
  settings: { title: "Site Settings", description: "Manage database-controlled site identity and shared defaults, including the site title, tagline, search metadata, and public contact links. Public page content remains managed in code." },
  profile: { title: "My Profile", description: "Review your personal information, account preferences, and security settings." },
  "work-diary": { title: "Work Diary", description: "Review the activity and milestone history shared for your own projects." },
};

type ModulePageProps = { params: Promise<{ slug: string[] }> };

export async function generateMetadata({ params }: ModulePageProps) {
  const { slug } = await params;
  return { title: modules[slug.join("/")]?.title ?? "Workspace" };
}

export default async function ModulePage({ params }: ModulePageProps) {
  const { slug } = await params;
  const module = modules[slug.join("/")];
  if (!module) notFound();
  return <DashboardModulePage title={module.title} description={module.description} />;
}
