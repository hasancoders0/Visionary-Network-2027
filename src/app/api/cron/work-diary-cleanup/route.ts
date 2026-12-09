import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import {
  executeWorkDiaryCleanup,
  hasValidWorkDiaryCronAuthorization,
  isWorkDiaryCronSecretConfigured,
  readWorkDiaryCleanupStatus,
} from "@/lib/cron/work-diary-cleanup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Please sign in to view cron status." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Only admins can view cron status." }, { status: 403, headers: { "Cache-Control": "no-store" } });

  try {
    const status = await readWorkDiaryCleanupStatus();
    return NextResponse.json({ ...status, secretConfigured: isWorkDiaryCronSecretConfigured() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cron/work-diary-cleanup] Could not read status:", error);
    return NextResponse.json({ error: "Cron status is unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request: Request) {
  if (!isWorkDiaryCronSecretConfigured()) return NextResponse.json({ error: "CRON_WORK_DIARY_SECRET is not configured." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  if (!hasValidWorkDiaryCronAuthorization(request.headers.get("authorization"))) return NextResponse.json({ error: "Unauthorized cron request." }, { status: 401, headers: { "Cache-Control": "no-store" } });

  try {
    const status = await executeWorkDiaryCleanup();
    return NextResponse.json({ ok: true, ...status }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cron/work-diary-cleanup] Cleanup failed:", error);
    return NextResponse.json({ error: "Work Diary cleanup failed. See the admin Cron page for the last error." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
