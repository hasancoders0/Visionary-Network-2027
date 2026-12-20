import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { connectMailbox, isEmailFolder, parseEmailSource, resolveFolderPath } from "@/lib/email/mailbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ uid: string; attachmentIndex: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Please sign in to access email attachments." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can access shared mailbox attachments." }, { status: 403 });

  const { uid, attachmentIndex } = await context.params;
  const folder = new URL(request.url).searchParams.get("folder") ?? "inbox";
  if (!/^\d+$/.test(uid) || !/^\d+$/.test(attachmentIndex) || !isEmailFolder(folder)) return NextResponse.json({ error: "Invalid attachment address." }, { status: 400 });

  const client = await connectMailbox().catch(() => null);
  if (!client) return NextResponse.json({ error: "Could not connect to the mailbox." }, { status: 503 });
  try {
    const path = await resolveFolderPath(client, folder);
    const lock = await client.getMailboxLock(path, { readOnly: true, acquireTimeout: 8_000 });
    try {
      const message = await client.fetchOne(uid, { uid: true, source: true }, { uid: true });
      if (message === false || !message || !message.source) return NextResponse.json({ error: "This email could not be found." }, { status: 404 });
      const parsed = await parseEmailSource(message.source);
      const attachment = parsed.attachments?.[Number(attachmentIndex)];
      if (!attachment?.content) return NextResponse.json({ error: "This attachment could not be found." }, { status: 404 });
      const content = attachment.content;
      const contentSize = typeof content === "string" ? Buffer.byteLength(content) : content.byteLength;
      if (contentSize > 15 * 1024 * 1024) return NextResponse.json({ error: "This attachment is larger than the 15 MB download limit." }, { status: 413 });
      const bytes = typeof content === "string" ? Buffer.from(content) : content instanceof ArrayBuffer ? Buffer.from(new Uint8Array(content)) : Buffer.from(Array.from(content));
      const filename = (attachment.filename || "email-attachment").replace(/[\r\n"\\/]/g, "_").slice(0, 160);
      return new NextResponse(bytes, { headers: {
        "Content-Type": attachment.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      } });
    } finally {
      lock.release();
    }
  } catch (error) {
    console.error("[email] Could not download attachment:", error);
    return NextResponse.json({ error: "Could not retrieve this attachment." }, { status: 503 });
  } finally {
    await client.logout().catch(() => undefined);
  }
}
