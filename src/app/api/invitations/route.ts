import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { sendWorkspaceInvitationEmail } from "@/lib/email/workspace-mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const roles = ["EMPLOYEE", "SALESPERSON", "ADMIN"] as const;
const employmentTypes: Record<string, "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP"> = { "Full-time": "FULL_TIME", "Part-time": "PART_TIME", Contract: "CONTRACT", Internship: "INTERNSHIP" };
const publicRoles: Record<string, string> = { EMPLOYEE: "Employee", SALESPERSON: "Salesperson", ADMIN: "Admin", CLIENT: "Client" };

export async function POST(request: Request) {
  const actor = await getAuthenticatedUser(request);
  if (!actor) return NextResponse.json({ error: "Please sign in to send invitations." }, { status: 401 });
  if (actor.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can invite workspace users." }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Invitation details are invalid." }, { status: 400 }); }

  const kind = body.kind === "client" ? "client" : body.kind === "team" ? "team" : null;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const businessEmail = kind === "team" && typeof body.businessEmail === "string" ? body.businessEmail.trim().toLowerCase() : email;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const role = kind === "client" ? "CLIENT" : typeof body.role === "string" && roles.includes(body.role as typeof roles[number]) ? body.role as typeof roles[number] : null;
  const employmentType = typeof body.employmentType === "string" ? employmentTypes[body.employmentType] : undefined;
  if (!kind || !name || name.length > 160 || !emailPattern.test(email) || !role || (kind === "team" && (!title || title.length > 160 || !emailPattern.test(businessEmail) || !employmentType))) {
    return NextResponse.json({ error: "Complete the required invitation details with valid email addresses." }, { status: 400 });
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const prisma = getPrismaClient();
  let userId = "";
  try {
    const existing = await prisma.user.findFirst({ where: { OR: [{ email: businessEmail }, ...(kind === "team" ? [{ adminProfile: { is: { businessEmail } } }, { employeeProfile: { is: { businessEmail } } }, { salespersonProfile: { is: { businessEmail } } }] : [])] }, select: { id: true } });
    if (existing) return NextResponse.json({ error: "An account already exists for this business email." }, { status: 409 });
    if (kind === "client") {
      const clientId = typeof body.clientId === "string" ? body.clientId : "";
      if (clientId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clientId)) return NextResponse.json({ error: "Invalid client." }, { status: 400 });
      const client = clientId
        ? await prisma.clientProfile.findUnique({ where: { id: clientId }, select: { id: true, userId: true, registrationStatus: true } })
        : await prisma.clientProfile.findUnique({ where: { email }, select: { id: true, userId: true, registrationStatus: true } });
      if (clientId && (!client || client.registrationStatus === "ARCHIVED")) return NextResponse.json({ error: "This client cannot be invited." }, { status: 409 });
      const emailOwner = await prisma.clientProfile.findUnique({ where: { email }, select: { id: true } });
      if (emailOwner && client && emailOwner.id !== client.id) return NextResponse.json({ error: "This email belongs to another client." }, { status: 409 });
      if (client?.userId) return NextResponse.json({ error: "A client account already exists for this email." }, { status: 409 });
      const invited = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({ data: {
          email, role: "CLIENT", status: "INVITED", invitationStatus: "PENDING", invitationTokenHash: tokenHash, invitationExpiresAt: expiresAt, invitedById: actor.id,
        }, select: { id: true } });
        if (client) await tx.clientProfile.update({ where: { id: client.id }, data: { userId: created.id, fullName: name, registrationStatus: "INVITED" } });
        else await tx.clientProfile.create({ data: { userId: created.id, fullName: name, email, registrationStatus: "INVITED" } });
        return created;
      });
      userId = invited.id;
    } else {
      const invited = await prisma.user.create({ data: {
        email: businessEmail, role, status: "INVITED", invitationStatus: "PENDING", invitationTokenHash: tokenHash, invitationExpiresAt: expiresAt, invitedById: actor.id,
        ...(role === "ADMIN" ? { adminProfile: { create: { name, title, businessEmail, canManageSite: true } } }
          : role === "EMPLOYEE" ? { employeeProfile: { create: { name, title, businessEmail, employmentType, canManageSite: body.canManageSite === true } } }
            : { salespersonProfile: { create: { name, title, businessEmail, employmentType } } }),
      }, select: { id: true } });
      userId = invited.id;
    }
  } catch (error) {
    console.error("[invitations] Could not create invitation:", error);
    const message = error instanceof Error && error.message.includes("Unique constraint") ? "An account or invitation already exists for this email." : "Could not create this invitation in the database.";
    return NextResponse.json({ error: message }, { status: 409 });
  }

  const baseUrl = (process.env.APP_BASE_URL || new URL(request.url).origin).replace(/\/$/, "");
  const acceptUrl = `${baseUrl}/accept-invite?token=${encodeURIComponent(token)}`;
  try {
    await sendWorkspaceInvitationEmail({ to: email, name, role: publicRoles[role], acceptUrl });
  } catch (error) {
    console.error("[invitations] Could not send invitation email:", error);
    await prisma.$transaction(async (tx) => {
      if (kind === "client") await tx.clientProfile.updateMany({ where: { userId }, data: { userId: null, registrationStatus: "UNREGISTERED" } });
      await tx.user.delete({ where: { id: userId } });
    }).catch(() => undefined);
    return NextResponse.json({ error: "The invitation was not sent. Check the workspace SMTP settings and try again." }, { status: 502 });
  }

  return NextResponse.json({ sent: true, invitationId: userId, acceptUrl }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
