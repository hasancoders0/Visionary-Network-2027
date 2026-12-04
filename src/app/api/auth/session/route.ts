import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    return NextResponse.json({ user }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[auth/session] Session check failed:", error);
    return NextResponse.json({ error: "Session service is unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
