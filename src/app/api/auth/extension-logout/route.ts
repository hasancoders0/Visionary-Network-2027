import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user?.extensionSessionId) {
      return extensionCorsJson(request, { error: "This Extension session is no longer active." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    await getPrismaClient().user.updateMany({
      where: { id: user.id, activeExtensionSessionId: user.extensionSessionId },
      data: { activeExtensionSessionId: null, activeExtensionSessionExpiresAt: null },
    });
    return extensionCorsJson(request, { signedOut: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[auth/extension-logout] Sign-out failed:", error);
    return extensionCorsJson(request, { error: "Could not sign out from this Extension session." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
