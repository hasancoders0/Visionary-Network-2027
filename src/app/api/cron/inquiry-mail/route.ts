import { NextResponse } from "next/server";
import { authorizedFollowUpCron } from "@/features/follow-ups/notification-job";
import { processInquiryMail } from "@/lib/email/inquiry-notifications";
export const maxDuration = 300;
export async function POST(request: Request) {
  if (!authorizedFollowUpCron(request.headers.get("authorization"))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try { return NextResponse.json(await processInquiryMail()); }
  catch { return NextResponse.json({ error: "Inquiry mail unavailable." }, { status: 503 }); }
}
