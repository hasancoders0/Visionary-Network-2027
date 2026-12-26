const base = process.env.TEST_BASE_URL || "http://localhost:3000";
const id = process.argv[2];
async function main() {
  if (!id || !process.env.TEST_ADMIN_USER || !process.env.TEST_ADMIN_PASSWORD) throw new Error("Provide QA invoice ID and test login environment variables.");
  const login = await fetch(base + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: process.env.TEST_ADMIN_USER, password: process.env.TEST_ADMIN_PASSWORD }) });
  const cookie = login.headers.get("set-cookie")?.split(";")[0];
  if (!login.ok || !cookie) throw new Error("Login failed.");
  const headers = { Cookie: cookie };
  const list = await fetch(base + "/api/billing", { headers }).then(r => r.json());
  const invoice = list.invoices?.find(item => item.id === id);
  if (!invoice || !invoice.description.startsWith("QA invoice flow ") || invoice.projectId) throw new Error("Only standalone QA invoices can be edited.");
  for (const path of ["/invoices/" + id, "/invoices/" + id + "/edit"]) {
    const response = await fetch(base + path, { headers });
    const html = await response.text();
    if (!response.ok || html.includes("Application error: a server-side exception")) throw new Error(path + " failed: " + response.status);
    console.log(path, response.status);
  }
  const response = await fetch(base + "/api/invoices/" + id, { method: "PUT", headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ snapshot: { projectName: "", clientName: "QA Test", companyName: "", clientEmail: "invoice-test@example.invalid" },
      items: [{ description: "QA manual edited", amount: "30.00" }], currency: "USD",
      issuedAt: new Date().toISOString().slice(0, 10), dueAt: new Date().toISOString().slice(0, 10),
      received: "0.00", expectedReceived: "0.00",
      billingMeta: { status: "DRAFT", contactPhone: "", transactionReference: "", note: "Local QA test edited", receipt: null } }) });
  if (!response.ok) throw new Error("Edit failed: " + await response.text());
  console.log("Manual invoice edit verified");
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
