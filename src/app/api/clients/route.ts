import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { pendingClientAccount, withPendingClientAccount } from "@/features/clients/pending-client-account";
import { INTERNAL_PROJECT_EMAIL } from "@/features/projects/project-work-type";

export async function POST(request: Request) {
  const actor = await getAuthenticatedUser(request);
  if (!actor) return NextResponse.json({ error: "Please sign in to create clients." }, { status: 401 });
  if (actor.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can create clients." }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Invalid client details." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid client details." }, { status: 400 });
  const read = (key: string) => typeof body[key] === "string" ? (body[key] as string).trim() : "";
  const fullName = read("fullName");
  const email = read("email").toLowerCase();
  if (!fullName || fullName.length > 160 || (email && (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)))) {
    return NextResponse.json({ error: "Enter a client name and a valid email address if provided." }, { status: 400 });
  }
  const accountEmail = read("accountEmail").toLowerCase();
  const username = read("username");
  const registrationStatus = read("registrationStatus") || "UNREGISTERED";
  if ((accountEmail && (accountEmail.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(accountEmail))) || (username && !/^[a-zA-Z0-9._-]{3,32}$/.test(username)) || !["UNREGISTERED", "ARCHIVED"].includes(registrationStatus)) {
    return NextResponse.json({ error: "Enter a valid sign-in email, username and profile status." }, { status: 400 });
  }
  const details = { companyName: read("companyName"), phone: read("phone"), location: read("location"), whatsappNumber: read("whatsappNumber"), source: read("source") };
  if (Object.values(details).some(value => value.length > 255)) return NextResponse.json({ error: "Client details must be 255 characters or fewer." }, { status: 400 });
  const prisma = getPrismaClient();
  try {
    for (const address of new Set([email, accountEmail].filter(Boolean))) {
      const [profile, account] = await Promise.all([
        prisma.clientProfile.findFirst({ where: { email: { equals: address, mode: "insensitive" } }, select: { id: true } }),
        prisma.user.findFirst({ where: { email: { equals: address, mode: "insensitive" } }, select: { id: true } }),
      ]);
      if (profile || account) return NextResponse.json({ error: "A client or account already uses this email." }, { status: 409 });
    }
    const client = await prisma.clientProfile.create({ data: {
      fullName, email: email || null, registrationStatus: registrationStatus as "UNREGISTERED" | "ARCHIVED", profilePreferences: withPendingClientAccount(null, accountEmail, username), companyName: details.companyName || null, phone: details.phone || null,
      location: details.location || null, whatsappNumber: details.whatsappNumber || null, source: details.source || null,
    }, select: { id: true } });
    return NextResponse.json({ client }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return NextResponse.json({ error: "A client already uses this email." }, { status: 409 });
    console.error("[clients/create] Could not create client:", error);
    return NextResponse.json({ error: "Could not save the client." }, { status: 503 });
  }
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to view clients." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can view the client directory." }, { status: 403 });

    const users = await getPrismaClient().user.findMany({
      where: { role: "CLIENT" },
      select: {
        id: true,
        email: true,
        status: true,
        createdAt: true,
        clientProfile: { select: { id: true, fullName: true, email: true, companyName: true, phone: true, location: true, source: true, registrationStatus: true, whatsappNumber: true } },
      },
      orderBy: { email: "asc" },
    });
    const clients = users.map((account) => ({
      id: account.id,
      userStatus: account.status,
      fullName: account.clientProfile?.fullName ?? account.email ?? "Client account",
      email: account.clientProfile?.email ?? null,
      companyName: account.clientProfile?.companyName ?? null,
      phone: account.clientProfile?.phone ?? null,
      location: account.clientProfile?.location ?? null,
      source: account.clientProfile?.source ?? null,
      whatsappNumber: account.clientProfile?.whatsappNumber ?? null,
      registrationStatus: account.clientProfile?.registrationStatus ?? "REGISTERED",
      createdAt: account.createdAt.toISOString(),
      accountEmail: account.email,
    }));

    const unregistered = await getPrismaClient().clientProfile.findMany({ where: { userId: null, OR: [{ email: null }, { email: { not: INTERNAL_PROJECT_EMAIL } }] }, orderBy: { fullName: "asc" } });
    const contacts = unregistered.map((profile) => ({ id: profile.id, userStatus: "UNREGISTERED", fullName: profile.fullName, email: profile.email, companyName: profile.companyName, phone: profile.phone, location: profile.location, source: profile.source, whatsappNumber: profile.whatsappNumber, registrationStatus: profile.registrationStatus, createdAt: profile.createdAt.toISOString(), accountEmail: pendingClientAccount(profile.profilePreferences).accountEmail || null }));
    return NextResponse.json({ clients: [...clients, ...contacts] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[clients/list] Could not load client accounts:", error);
    return NextResponse.json({ error: "Could not load the client directory from the database." }, { status: 503 });
  }
}
