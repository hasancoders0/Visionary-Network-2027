import { enqueueInquiryMail, processInquiryMail } from "@/lib/email/inquiry-notifications";
import { after, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { inquirySchema } from "@/features/project-requests/inquiry-schema";
import { allowInquirySubmission } from "@/features/project-requests/inquiry-rate-limit";
import { getInquiryPackage } from "@/features/project-requests/inquiry-package";
import { getPrismaClient } from "@/lib/database/prisma";

export async function POST(request: Request) {
  try {
    if (!(await allowInquirySubmission(request))) return NextResponse.json({ error: "Too many requests. Please try again in 10 minutes." }, { status: 429, headers: { "Retry-After": "600" } });
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 16000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    const body = await request.text();
    if (body.length > 16000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    let json: unknown;
    try { json = JSON.parse(body); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
    if (json && typeof json === "object" && "website_url" in json && json.website_url) return NextResponse.json({ received: true }, { status: 201 });
    const parsed = inquirySchema.safeParse(json);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Check your details." }, { status: 400 });
    const { consent: _consent, packageKey, ...data } = parsed.data;
    const selectedPackage = packageKey ? await getInquiryPackage(data.slug, packageKey) : null;
    if (packageKey && (!selectedPackage || data.kind !== "service")) return NextResponse.json({ error: "This package is no longer available. Please choose a service again." }, { status: 400 });
    const inquiry = await getPrismaClient().$transaction(async (tx) => {
      const created = await tx.projectInquiry.create({ data: {
        ...data,
        ...(selectedPackage ? { itemName: selectedPackage.serviceTitle } : {}),
        whatsappNumber: data.contactMethod === "whatsapp" ? data.whatsappNumber : "", consentAt: new Date(),
      }, select: { id: true } });
      if (selectedPackage) await tx.$executeRaw`UPDATE "ProjectInquiry" SET "packageDetails" = ${JSON.stringify(selectedPackage.details)}::jsonb WHERE "id" = ${created.id}::uuid`;
      await enqueueInquiryMail(tx, created.id);
      return created;
    });
    after(async () => { try { await processInquiryMail(inquiry.id); } catch { console.error("[inquiry-mail] Delivery deferred"); } });
    return NextResponse.json({ id: inquiry.id }, { status: 201 });
  } catch (error) {
    console.error("[inquiries] submission failed", error);
    return NextResponse.json({ error: "Could not save your enquiry. Please try again." }, { status: 503 });
  }
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    if (!["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
    if (new URL(request.url).searchParams.get("count") === "new") {
      const count = await getPrismaClient().projectInquiry.count({ where: { status: "New" } });
      return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
    }
    const db = getPrismaClient();
    const [records, packages] = await Promise.all([
      db.projectInquiry.findMany({ orderBy: { createdAt: "desc" } }),
      db.$queryRaw<Array<{ id: string; packageDetails: unknown }>>`SELECT "id", "packageDetails" FROM "ProjectInquiry" WHERE "packageDetails" IS NOT NULL`,
    ]);
    const packagesById = new Map(packages.map((item) => [item.id, item.packageDetails]));
    const inquiries = records.map((record) => ({ ...record, packageDetails: packagesById.get(record.id) ?? null }));
    return NextResponse.json({ inquiries }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[inquiries] list failed", error);
    return NextResponse.json({ error: "Could not load inquiries." }, { status: 503 });
  }
}
