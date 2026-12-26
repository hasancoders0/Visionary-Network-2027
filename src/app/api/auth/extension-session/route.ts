import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";
import { CONTINUOUS_TRACKING_LIMIT_SECONDS } from "@/features/work-diary/tracking-policy";

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return extensionCorsJson(request, { error: "Your extension session has expired. Please sign in again." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    return extensionCorsJson(request, { user, continuousLimitSeconds: CONTINUOUS_TRACKING_LIMIT_SECONDS }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[auth/extension-session] Session check failed:", error);
    return extensionCorsJson(request, { error: "Session service is unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
