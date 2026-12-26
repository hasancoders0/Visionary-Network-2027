// Run against a local development server with TEST_ADMIN_USER and TEST_ADMIN_PASSWORD.
// Creates clearly labelled test records. Does not send email or delete records.
const base = process.env.TEST_BASE_URL || "http://localhost:3000";
const tag = "QA invoice flow " + Date.now();
let cookie = "";
async function request(path, method = "GET", body) {
  const response = await fetch(base + path, {
    method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(method + " " + path + " " + response.status + ": " + JSON.stringify(data));
  return { data, response };
}
async function main() {
  if (!process.env.TEST_ADMIN_USER || !process.env.TEST_ADMIN_PASSWORD) throw new Error("Set test login environment variables.");
  const login = await request("/api/auth/login", "POST", { identity: process.env.TEST_ADMIN_USER, password: process.env.TEST_ADMIN_PASSWORD });
  if (login.data.user.role !== "ADMIN") throw new Error("Admin test account required.");
  cookie = login.response.headers.get("set-cookie")?.split(";")[0] || "";
  if (!cookie) throw new Error("No session cookie.");
  const { data: options } = await request("/api/opportunity-editor");
  const client = options.clients[0], service = options.services[0];
  if (!client?.email || !service) throw new Error("A client with email and a published service are required.");
  const { data: opp } = await request("/api/opportunity-editor", "POST", {
    contactType: "client", contactId: client.id, serviceId: service.id, ownerId: options.viewerId,
    currency: "USD", estimatedValue: "125", notes: tag, followUps: ["2099-01-01"],
  });
  console.log("Opportunity:", opp.id);
  const { data: project } = await request("/api/won-project-request", "POST", {
    opportunityId: opp.id, name: tag, note: "Local QA test", brief: "Invoice flow test",
    budgetType: "FIXED_PRICE", budget: "125", currency: "USD",
    billingTerms: { billingType: "FULL", schedule: "ON_COMPLETION" }, startDate: "", completionDate: "",
  });
  console.log("Project in review:", project.projectId);
  const { data: billing } = await request("/api/billing?projectId=" + project.projectId);
  if (billing.project.name !== tag || billing.project.budgetAmount !== "125.00") throw new Error("Project billing mismatch.");
  const today = new Date().toISOString().slice(0, 10);
  await request("/api/projects", "PUT", { id: project.projectId, name: tag, clientName: client.fullName,
    clientEmail: client.email, serviceType: service.title, status: "Planning", budgetType: "Fixed price",
    budget: "125", currency: "USD", billingTerms: { billingType: "FULL", schedule: "ON_COMPLETION" },
    startDate: today, completionDate: "", teamMemberIds: [options.viewerId], assets: [], briefHtml: "Invoice flow test" });
  console.log("Project approved");
  const snapshot = { projectName: tag, clientName: "QA Test", companyName: "", clientEmail: "invoice-test@example.invalid" };
  const invoiceBody = { action: "invoice", projectId: project.projectId, currency: "USD", snapshot,
    items: [{ description: tag, amount: "125.00" }], issuedAt: today, dueAt: today, received: "0.00",
    billingMeta: { status: "DRAFT", contactPhone: "", transactionReference: "", note: "Local QA test", receipt: null } };
  const { data: invoice } = await request("/api/billing", "POST", invoiceBody);
  console.log("Project invoice:", invoice.id);
  const { data: manual } = await request("/api/billing", "POST", { ...invoiceBody, projectId: null,
    snapshot: { ...snapshot, projectName: "" }, items: [{ description: tag + " manual", amount: "25.00" }] });
  console.log("Manual invoice:", manual.id);
  for (const id of [invoice.id, manual.id]) {
    const pdf = await fetch(base + "/api/invoices/" + id + "/pdf", { headers: { Cookie: cookie } });
    const bytes = Buffer.from(await pdf.arrayBuffer());
    if (!pdf.ok || bytes.subarray(0, 5).toString() !== "%PDF-") throw new Error("PDF failed for " + id + ": " + pdf.status);
    console.log("PDF verified:", id, bytes.length, "bytes");
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
