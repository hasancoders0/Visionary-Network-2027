import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { INTERNAL_PROJECT_EMAIL } from "@/features/projects/project-work-type";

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
    const contacts = unregistered.map((profile) => ({ id: profile.id, userStatus: "UNREGISTERED", fullName: profile.fullName, email: profile.email, companyName: profile.companyName, phone: profile.phone, location: profile.location, source: profile.source, whatsappNumber: profile.whatsappNumber, registrationStatus: profile.registrationStatus, createdAt: profile.createdAt.toISOString(), accountEmail: null }));
    return NextResponse.json({ clients: [...clients, ...contacts] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[clients/list] Could not load client accounts:", error);
    return NextResponse.json({ error: "Could not load the client directory from the database." }, { status: 503 });
  }
}
