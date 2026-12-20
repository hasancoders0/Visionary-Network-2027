import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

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

    return NextResponse.json({ clients }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[clients/list] Could not load client accounts:", error);
    return NextResponse.json({ error: "Could not load the client directory from the database." }, { status: 503 });
  }
}
