import { NextResponse } from "next/server";
import { authorizedFollowUpCron, processFollowUpNotifications } from "@/features/follow-ups/notification-job";

export const maxDuration = 300;
export async function POST(request: Request) {
  if (!authorizedFollowUpCron(request.headers.get("authorization"))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    return NextResponse.json(await processFollowUpNotifications());
  } catch {
    return NextResponse.json({ error: "Follow-up notification job unavailable. Check SMTP configuration." }, { status: 503 });
  }
}
