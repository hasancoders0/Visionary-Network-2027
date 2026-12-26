const base = process.env.TEST_BASE_URL || "http://localhost:3000";
async function main() {
  const login = await fetch(base + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: process.env.TEST_ADMIN_USER, password: process.env.TEST_ADMIN_PASSWORD }) });
  const cookie = login.headers.get("set-cookie")?.split(";")[0];
  if (!login.ok || !cookie) throw new Error("Admin login required.");
  async function call(path, method, body) {
    const r = await fetch(base + path, { method, headers: { Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await r.json();
    if (!r.ok) throw new Error(method + " " + path + " " + r.status + " " + JSON.stringify(data));
    return data;
  }
  const today = new Date().toISOString().slice(0, 10);
  const common = { snapshot: { projectName: "", clientName: "QA status test", companyName: "", clientEmail: "status-test@example.invalid" },
    items: [{ description: "QA status test " + Date.now(), amount: "30.00" }], currency: "USD", issuedAt: today, dueAt: today };
  const meta = status => ({ status, contactPhone: "", transactionReference: "", note: "QA status test", receipt: null });
  let id = process.env.TEST_STATUS_INVOICE_ID;
  let previous = "0.00";
  if (id) {
    const list = await fetch(base + "/api/billing", { headers: { Cookie: cookie } }).then(r => r.json());
    const row = list.invoices.find(i => i.id === id && i.description.startsWith("QA status test "));
    if (!row) throw new Error("Only QA status test invoices can be resumed.");
    previous = row.received;
    common.items = [{ description: row.description, amount: row.amount }];
  } else {
    ({ id } = await call("/api/billing", "POST", { action: "invoice", ...common, received: "0.00", billingMeta: meta("DRAFT") }));
  }
  console.log("QA invoice", id);
  for (const [status, received] of [["PAID", "30.00"], ["PARTIAL", "10.00"], ["DRAFT", "0.00"], ["SENT", "0.00"], ["VOID", "0.00"]]) {
    await call("/api/invoices/" + id, "PUT", { ...common, received, expectedReceived: previous, correctionConfirmed: true, billingMeta: meta(status) });
    console.log(status, received, "OK");
    previous = received;
  }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
