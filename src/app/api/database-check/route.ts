import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { connection, NextResponse } from "next/server";
import { getNeonSql } from "@/lib/database/neon";

export async function GET() {
  await connection();

  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ ok: false, message: "This diagnostic endpoint is available only in local development." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const user = await getAuthenticatedUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ ok: false }, { status: 403, headers: { "Cache-Control": "no-store" } });

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ ok: false, message: "DATABASE_URL is missing from the local environment." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const sql = getNeonSql();
    const rows = await sql`SELECT current_timestamp AS checked_at`;
    return NextResponse.json({ ok: true, provider: "Neon PostgreSQL", checkedAt: rows[0].checked_at }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[database-check] Neon connection failed:", error);
    return NextResponse.json({ ok: false, message: "Could not connect. Check the local database configuration and server log." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
