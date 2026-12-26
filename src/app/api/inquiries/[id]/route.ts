import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { inquiryStatuses } from "@/features/project-requests/inquiry-schema";
import { getPrismaClient } from "@/lib/database/prisma";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    if (!["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const { id } = await context.params;
    const parsed = z.union([z.object({ status: z.enum(inquiryStatuses) }), z.object({ review: z.literal(true) })]).safeParse(await request.json().catch(() => null));
    if (!z.uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ error: "Invalid update." }, { status: 400 });
    const db = getPrismaClient();
    if ("review" in parsed.data) {
      await db.projectInquiry.updateMany({ where: { id, status: "New" }, data: { status: "Reviewed" } });
      const inquiry = await db.projectInquiry.findUnique({ where: { id } });
      return inquiry ? NextResponse.json({ inquiry }) : NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    }
    const inquiry = await db.projectInquiry.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ inquiry });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    console.error("[inquiries] update failed", error);
    return NextResponse.json({ error: "Could not update inquiry." }, { status: 503 });
  }
}
