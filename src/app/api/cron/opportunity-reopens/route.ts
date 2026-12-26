import { NextResponse } from "next/server";
import { hasValidWorkDiaryCronAuthorization } from "@/lib/cron/work-diary-cleanup";
import { processDueReopens } from "@/features/opportunities/lifecycle";

export async function POST(request: Request) {
  if (!hasValidWorkDiaryCronAuthorization(request.headers.get("authorization"))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    return NextResponse.json({ reopened: await processDueReopens() });
  } catch (error) {
    console.error("[opportunity-reopens]", error);
    return NextResponse.json({ error: "Could not process scheduled reopens." }, { status: 503 });
  }
}
