import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { runStudioQuery, studioSchema } from "@/features/database-studio/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
function reply(data: unknown, status = 200) { return NextResponse.json(data, { status, headers }); }

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (user?.role !== "ADMIN") return reply({ error: "Admin access required." }, 403);
  try { return reply({ tables: await studioSchema(), engine: "PostgreSQL" }); }
  catch { return reply({ error: "Unable to load database information." }, 500); }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (user?.role !== "ADMIN") return reply({ error: "Admin access required." }, 403);
  // Require same-origin browser requests for state-changing operations.
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return reply({ error: "Invalid origin." }, 403);
  try {
    const body = await request.json();
    if (typeof body.sql !== "string") return reply({ error: "SQL is required." }, 400);
    return reply(await runStudioQuery(body.sql, body.confirmed === true));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    // Avoid returning database connection details or SQL errors containing data.
    const known = /^(Query is too long|Invalid SQL|Run one statement|Only SELECT|Unsupported SQL|Table is not|This table is|Column is not|UPDATE and DELETE|Confirm the change|More than 100)/.test(message);
    return reply({ error: known ? message : "Database rejected the query. Check column types, required fields and constraints. Changes were rolled back." }, 400);
  }
}
