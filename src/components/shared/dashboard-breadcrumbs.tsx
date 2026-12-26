import Link from "next/link";
import { ChevronRight, House } from "lucide-react";

type NavigationLink = { href: string; label: string };

function segmentLabel(segment: string, parent: string) {
  let decoded = segment;
  try { decoded = decodeURIComponent(segment); } catch { /* Keep malformed segments readable. */ }
  if (decoded === "new") return parent === "projects" ? "New project" : parent === "tasks" ? "New task" : "New";
  if (decoded === "edit") return parent === "projects" || parent.startsWith("project") ? "Edit project" : "Edit";
  if (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(decoded)) return "Details";
  return decoded.replace(/-\d+$/, "").replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function DashboardBreadcrumbs({ pathname, links }: { pathname: string; links: NavigationLink[] }) {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/dashboard" || path === "/") return null;
  const base = links.filter((link) => path === link.href || path.startsWith(link.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const parts: NavigationLink[] = [{ href: "/dashboard", label: "Dashboard" }];
  if (base && base.href !== "/dashboard") {
    parts.push(base);
    const remainder = path.slice(base.href.length).split("/").filter(Boolean);
    let current = base.href;
    let parent = base.href.split("/").at(-1) || "";
    for (const segment of remainder) {
      current += "/" + segment;
      parts.push({ href: current, label: segment === "edit" && base.href === "/projects" ? "Edit project" : segmentLabel(segment, parent) });
      parent = segment;
    }
  } else {
    const segments = path.split("/").filter(Boolean);
    let current = "";
    let parent = "";
    for (const segment of segments) {
      current += "/" + segment;
      parts.push({ href: current, label: segmentLabel(segment, parent) });
      parent = segment;
    }
  }
  return <nav aria-label="Breadcrumb" className="mb-4 min-w-0">
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
      {parts.map((part, index) => <li key={part.href} className="inline-flex min-w-0 items-center gap-2">
        {index > 0 && <ChevronRight size={13} aria-hidden="true" className="shrink-0 text-slate-400" />}
        {index === parts.length - 1 ? <span aria-current="page" className="break-words font-semibold text-slate-800">{part.label}</span>
          : <Link href={part.href} className="inline-flex items-center gap-1.5 rounded-sm transition hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
            {index === 0 && <House size={14} aria-hidden="true" />}{part.label}
          </Link>}
      </li>)}
    </ol>
  </nav>;
}
