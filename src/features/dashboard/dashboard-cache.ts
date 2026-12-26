type Entry = { response: Response; at: number };
const TTL = 15 * 60 * 1000;
const entries = new Map<string, Entry>();
const inflight = new Map<string, Promise<Response>>();
let account: string | null = null;
let generation = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const allowed = /^\/api\/(workspace-records|projects|tasks|clients|team-management|billing|inquiries|follow-ups|calendar|my-activities|shared-invoices|invoices|todo|time-tracker|attendance|staff-profile|client-profile|cms|invoice-projects)(\/|\?|$)/;

export function clearDashboardCache() {
  generation++;
  account = null;
  entries.clear();
  inflight.clear();
  if (timer) clearInterval(timer);
  timer = undefined;
}

async function refresh(url: string, init?: RequestInit): Promise<Response> {
  const current = generation;
  const existing = inflight.get(url);
  if (existing) return (await existing).clone();
  const request = fetch(url, { ...init, signal: undefined, cache: "no-store" }).then(response => {
    if (response.ok && generation === current) {
      entries.set(url, { response: response.clone(), at: Date.now() });
      if (entries.size > 150) entries.delete(entries.keys().next().value!);
    }
    return response;
  });
  inflight.set(url, request);
  try { return (await request).clone(); }
  finally { if (inflight.get(url) === request) inflight.delete(url); }
}

export function activateDashboardCache(id: string, role: string) {
  if (account === id) return;
  clearDashboardCache();
  account = id;
  const now = new Date();
  const calendar = "/api/calendar?year=" + now.getFullYear() + "&month=" + (now.getMonth() + 1);
  const common = ["/api/workspace-records/projects", "/api/workspace-records/tasks", "/api/workspace-records/todo", calendar];
  const extra = role === "admin" ? [
    "/api/clients", "/api/team-management/directory", "/api/workspace-records/leads",
    "/api/workspace-records/opportunities", "/api/inquiries", "/api/billing",
    "/api/follow-ups", "/api/staff-profile", "/api/cms/services", "/api/cms/products",
    "/api/cms/catalog/tools", "/api/cms/catalog/blogs", "/api/cms/catalog/case-studies",
    "/api/cms/catalog/service-areas", ...["Services","Products","Tools","Blogs"].map(t => "/api/cms/categories?type=" + t),
    "/api/attendance?directory=1", "/api/team-management"
  ] : role === "salesperson" ? [
    "/api/workspace-records/leads", "/api/workspace-records/opportunities", "/api/inquiries",
    "/api/follow-ups?personal=1", "/api/staff-profile"
  ] : role === "employee" ? ["/api/staff-profile"] : ["/api/client-profile"];
  // Limit concurrent requests so login remains responsive.
  const urls = [...common, ...extra];
  const current = generation;
  void (async () => {
    for (let i = 0; i < urls.length && generation === current; i += 4) {
      await Promise.allSettled(urls.slice(i, i + 4).map(url => refresh(url)));
    }
  })();
  timer = setInterval(() => {
    // Keep the previous responses available until each replacement succeeds.
    void Promise.allSettled([...entries.keys()].map(url => refresh(url)));
  }, TTL);
}

export async function dashboardFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (typeof input !== "string" || !input.startsWith("/api/")) return fetch(input, init);
  const method = (init?.method ?? "GET").toUpperCase();
  if (method !== "GET") {
    const response = await fetch(input, init);
    if (response.ok && account) {
      generation++;
      inflight.clear();
      const urls = [...entries.keys()];
      // Refresh immediately after a successful write.
      entries.clear();
      void Promise.allSettled(urls.map(url => refresh(url)));
      window.dispatchEvent(new Event("dashboard-data-changed"));
    }
    return response;
  }
  if (!account || !allowed.test(input)) return fetch(input, init);
  const cached = entries.get(input);
  if (cached) {
    if (Date.now() - cached.at >= TTL) void refresh(input, init).catch(() => undefined);
    return cached.response.clone();
  }
  return refresh(input, init);
}

export function refreshDashboardCache() {
  generation++;
  inflight.clear();
  const urls = [...entries.keys()];
  entries.clear();
  void Promise.allSettled(urls.map(url => refresh(url)));
  window.dispatchEvent(new Event("dashboard-data-changed"));
}

export function getDashboardCacheStatus() {
  return { active: Boolean(account), entries: entries.size, minutes: TTL / 60000 };
}
