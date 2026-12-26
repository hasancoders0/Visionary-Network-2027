import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { exportJsonBackup, inspectJsonBackup, restoreJsonBackup, compareJsonBackup, maxBackupBytes } from "@/lib/system/json-database-backup";

export const runtime = "nodejs";
export const maxDuration = 300;
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers });

function signature(value: string) {
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) throw new Error("Authentication is not configured.");
  return createHmac("sha256", process.env.AUTH_SECRET).update(value).digest("base64url");
}
function previewToken(text: string, userId: string) {
  const hash = createHash("sha256").update(text).digest("hex");
  const payload = Buffer.from(JSON.stringify({ hash, userId, expires: Date.now() + 15 * 60_000 })).toString("base64url");
  return payload + "." + signature(payload);
}
function validPreview(token: string, text: string, userId: string) {
  try {
    const [payload, supplied] = token.split(".");
    const expected = Buffer.from(signature(payload)), received = Buffer.from(supplied || "");
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.userId === userId && data.expires > Date.now() &&
      data.hash === createHash("sha256").update(text).digest("hex");
  } catch { return false; }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (user?.role !== "ADMIN") return fail("Admin access required.", 403);
  let origin: URL;
  try { origin = new URL(request.headers.get("origin") || ""); } catch { return fail("Invalid request origin.", 403); }
  if (origin.host !== request.headers.get("host")) return fail("Invalid request origin.", 403);
  try {
    if ((request.headers.get("content-type") || "").includes("multipart/form-data")) {
      const length = Number(request.headers.get("content-length"));
      if (!length || length > maxBackupBytes + 65536) return fail("Upload must be under 64 MB.", 413);
      const form = await request.formData(), file = form.get("file"), mode = form.get("mode");
      if (!(file instanceof File) || file.size > maxBackupBytes)
        return fail("Select a JSON backup.", 400);
      const text = await file.text();
      try { inspectJsonBackup(text); } catch (error) { return fail(error instanceof Error ? error.message : "Invalid backup.", 400); }
      if (form.get("action") === "check") {
        const report = await compareJsonBackup(text);
        return NextResponse.json({ report, token: previewToken(text, user.id) }, { headers });
      }
      if (!["keep", "overwrite"].includes(String(mode)) || form.get("confirmation") !== "RESTORE" ||
        !validPreview(String(form.get("token") || ""), text, user.id))
        return fail("Check status again before confirming restore.", 400);
      const result = await restoreJsonBackup(text, mode as "keep" | "overwrite");
      revalidateTag("site-settings", { expire: 0 });
      revalidateTag("system-settings", { expire: 0 });
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true, ...result }, { headers });
    }
    const data = await request.json().catch(() => null);
    if (data?.action !== "download") return fail("Unknown backup action.", 400);
    const json = await exportJsonBackup();
    return new Response(json, { headers: { ...headers, "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="vnet-database-${new Date().toISOString().slice(0,10)}.json"` } });
  } catch (error) {
    // Database errors may contain row values or connection details.
    const message = error instanceof Error && /^(JSON backup|Invalid JSON|Unsupported JSON|Invalid table|Backup contains|Backup columns|A backup table|The backup has|The selected database)/.test(error.message)
      ? error.message : "Database operation failed. Check the destination schema and connection. No restore changes were committed.";
    return fail(message, 503);
  }
}
