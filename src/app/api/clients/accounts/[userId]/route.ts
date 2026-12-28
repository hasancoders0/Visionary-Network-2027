import { pendingClientAccount, withPendingClientAccount } from "@/features/clients/pending-client-account";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

type RouteContext = { params: Promise<{ userId: string }> };
const userStatuses = ["INVITED", "ACTIVE", "ON_LEAVE", "TERMINATED", "DISABLED"] as const;
const registrationStatuses = ["UNREGISTERED", "INVITED", "REGISTERED", "ARCHIVED"] as const;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function requireAdmin() {
  const user = await getAuthenticatedUser();
  if (!user) return { response: NextResponse.json({ error: "Please sign in to manage clients." }, { status: 401 }) };
  if (user.role !== "ADMIN") return { response: NextResponse.json({ error: "Only administrators can manage client accounts." }, { status: 403 }) };
  return { user };
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const access = await requireAdmin();
    if (access.response) return access.response;
    const { userId } = await context.params;
    const account = await getPrismaClient().user.findFirst({
      where: { id: userId, role: "CLIENT" },
      select: { id: true, email: true, username: true, status: true, createdAt: true, clientProfile: { select: { fullName: true, email: true, companyName: true, phone: true, location: true, source: true, registrationStatus: true, whatsappNumber: true } } },
    });
    if (!account) {
      const profile = await getPrismaClient().clientProfile.findFirst({ where: { id: userId, userId: null } });
      if (!profile) return NextResponse.json({ error: "Client not found." }, { status: 404 });
      return NextResponse.json({ client: { id: profile.id, fullName: profile.fullName, ...pendingClientAccount(profile.profilePreferences), userStatus: "UNREGISTERED", email: profile.email ?? "", companyName: profile.companyName ?? "", phone: profile.phone ?? "", location: profile.location ?? "", source: profile.source ?? "", whatsappNumber: profile.whatsappNumber ?? "", registrationStatus: profile.registrationStatus } });
    }
    return NextResponse.json({ client: {
      id: account.id,
      accountEmail: account.email ?? "",
      username: account.username ?? "",
      userStatus: account.status,
      fullName: account.clientProfile?.fullName ?? account.email ?? "",
      email: account.clientProfile?.email ?? "",
      companyName: account.clientProfile?.companyName ?? "",
      phone: account.clientProfile?.phone ?? "",
      location: account.clientProfile?.location ?? "",
      source: account.clientProfile?.source ?? "",
      whatsappNumber: account.clientProfile?.whatsappNumber ?? "",
      registrationStatus: account.clientProfile?.registrationStatus ?? "REGISTERED",
      createdAt: account.createdAt.toISOString(),
    } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[clients/account] Could not load client account:", error);
    return NextResponse.json({ error: "Could not load this client account." }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const access = await requireAdmin();
    if (access.response) return access.response;
    const { userId } = await context.params;
    const body = await request.json() as Record<string, unknown>;
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const accountEmail = typeof body.accountEmail === "string" ? body.accountEmail.trim().toLowerCase() : "";
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const contactEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const userStatus = typeof body.userStatus === "string" ? body.userStatus : "";
    const registrationStatus = typeof body.registrationStatus === "string" ? body.registrationStatus : "";
    const prisma = getPrismaClient();
    const unregistered = await prisma.clientProfile.findFirst({ where: { id: userId, userId: null }, select: { id: true, profilePreferences: true } });
    if (unregistered) {
      if (!fullName || (contactEmail && !emailPattern.test(contactEmail)) || (accountEmail && !emailPattern.test(accountEmail)) || (username && !/^[a-zA-Z0-9._-]{3,32}$/.test(username)) || !["UNREGISTERED", "ARCHIVED"].includes(registrationStatus)) return NextResponse.json({ error: "Enter valid client details." }, { status: 400 });
      const optional = (key: string) => typeof body[key] === "string" ? (body[key] as string).trim() || null : null;
      await prisma.clientProfile.update({ where: { id: userId }, data: { fullName, registrationStatus: registrationStatus as "UNREGISTERED" | "ARCHIVED", profilePreferences: withPendingClientAccount(unregistered.profilePreferences, accountEmail, username), email: contactEmail || null, companyName: optional("companyName"), phone: optional("phone"), location: optional("location"), source: optional("source"), whatsappNumber: optional("whatsappNumber") } });
      return NextResponse.json({ ok: true });
    }
    if (!fullName || !emailPattern.test(accountEmail)) return NextResponse.json({ error: "Enter a client name and a valid account email." }, { status: 400 });
    if (username && !/^[a-zA-Z0-9._-]{3,32}$/.test(username)) return NextResponse.json({ error: "Username must be 3–32 characters using letters, numbers, periods, underscores, or hyphens." }, { status: 400 });
    if (!userStatuses.includes(userStatus as typeof userStatuses[number])) return NextResponse.json({ error: "Choose a valid account status." }, { status: 400 });
    if (!registrationStatuses.includes(registrationStatus as typeof registrationStatuses[number])) return NextResponse.json({ error: "Choose a valid client profile status." }, { status: 400 });
    if (contactEmail && !emailPattern.test(contactEmail)) return NextResponse.json({ error: "Enter a valid contact email or leave it blank." }, { status: 400 });

    const existing = await prisma.user.findFirst({ where: { id: userId, role: "CLIENT" }, select: { id: true, clientProfile: { select: { id: true } } } });
    if (!existing) return NextResponse.json({ error: "This client account could not be found." }, { status: 404 });

    const optionalText = (key: string) => typeof body[key] === "string" && (body[key] as string).trim() ? (body[key] as string).trim() : null;
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { email: accountEmail, username: username || null, status: userStatus as typeof userStatuses[number] } });
      const profileData = {
        fullName,
        email: contactEmail || null,
        companyName: optionalText("companyName"),
        phone: optionalText("phone"),
        location: optionalText("location"),
        source: optionalText("source"),
        whatsappNumber: optionalText("whatsappNumber"),
        registrationStatus: registrationStatus as typeof registrationStatuses[number],
      };
      if (existing.clientProfile) await tx.clientProfile.update({ where: { userId }, data: profileData });
      else await tx.clientProfile.create({ data: { ...profileData, userId } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[clients/account] Could not update client account:", error);
    const message = error instanceof Error && error.message.includes("Unique constraint") ? "That account or contact email is already in use." : "Could not save this client account.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
