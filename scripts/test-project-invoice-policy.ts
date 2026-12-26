import test from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "../src/generated/prisma/client";
import { checkProjectInvoice } from "../src/features/billing/project-invoice-policy";

function transaction(type: string, rows: { amount: string; status: string }[] = []) {
  return {
    $queryRaw: async () => [],
    project: { findUnique: async () => ({ budgetType: type === "NONE" ? "NO_BUDGET" : type === "HOURLY" ? "HOURLY" : "FIXED_PRICE",
      budgetAmount: new Prisma.Decimal(100), currency: "USD", billingTerms: { billingType: type } }) },
    projectInvoice: { findMany: async () => rows.map(r => ({ amount: new Prisma.Decimal(r.amount), billingMeta: { status: r.status }, currency: "USD" })) },
  } as unknown as Prisma.TransactionClient;
}

test("fixed project permits the remaining amount and rejects overbilling", async () => {
  const tx = transaction("PARTIAL", [{ amount: "60", status: "PAID" }, { amount: "90", status: "VOID" }]);
  assert.equal(await checkProjectInvoice(tx, "id", "40.00", "USD", "DRAFT"), null);
  assert.match((await checkProjectInvoice(tx, "id", "40.01", "USD", "DRAFT"))!, /40.00 remains/);
});
test("recurring rates do not impose a lifetime budget cap", async () => {
  assert.equal(await checkProjectInvoice(transaction("HOURLY"), "id", "500.00", "USD", "DRAFT"), null);
});
test("internal projects and currency mismatches are rejected", async () => {
  assert.match((await checkProjectInvoice(transaction("NONE"), "id", "1", "USD", "DRAFT"))!, /no budget/);
  assert.match((await checkProjectInvoice(transaction("FULL"), "id", "1", "EUR", "DRAFT"))!, /project currency/);
});
