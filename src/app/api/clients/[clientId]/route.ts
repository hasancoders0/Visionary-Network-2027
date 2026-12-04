import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

type RouteContext = { params: Promise<{ clientId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to view client details." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "This client page is not available." }, { status: 404 });

    const { clientId } = await context.params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clientId)) {
      return NextResponse.json({ error: "This client could not be found." }, { status: 404 });
    }

    const client = await getPrismaClient().clientProfile.findFirst({
      where: { id: clientId },
      select: {
        id: true,
        fullName: true,
        email: true,
        companyName: true,
        phone: true,
        location: true,
        source: true,
        registrationStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!client) return NextResponse.json({ error: "This client could not be found or you do not have access to it." }, { status: 404 });

    return NextResponse.json({ client }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[clients/detail] Could not load client details:", error);
    return NextResponse.json({ error: "Could not load this client from the database." }, { status: 503 });
  }
}
