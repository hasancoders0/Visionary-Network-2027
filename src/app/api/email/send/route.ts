import { NextResponse } from "next/server";
import { createTransport } from "nodemailer";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { connectMailbox, getMailboxConfig, isEmailFolder, resolveFolderPath } from "@/lib/email/mailbox";

export const runtime = "nodejs";

type ReplyReference = { folder: string; uid: number };
const simpleEmailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Please sign in to send email." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can send from the shared inquiries mailbox." }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "The email content was not valid." }, { status: 400 }); }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const requestedTo = typeof body.to === "string" ? body.to.trim() : "";
  const requestedSubject = typeof body.subject === "string" ? body.subject.trim() : "";
  if (!text || text.length > 200_000 || requestedSubject.length > 500 || /[\r\n]/.test(requestedSubject)) {
    return NextResponse.json({ error: "Add a message and a valid subject. Messages must be under 200,000 characters." }, { status: 400 });
  }

  let recipient = requestedTo;
  let subject = requestedSubject || "(No subject)";
  let inReplyTo: string | undefined;
  const reply = body.replyReference as Partial<ReplyReference> | undefined;
  if (reply && typeof reply === "object") {
    if (typeof reply.folder !== "string" || !isEmailFolder(reply.folder) || typeof reply.uid !== "number" || !Number.isSafeInteger(reply.uid) || reply.uid < 1) {
      return NextResponse.json({ error: "The email being replied to could not be identified." }, { status: 400 });
    }
    const client = await connectMailbox().catch(() => null);
    if (!client) return NextResponse.json({ error: "Could not connect to the mailbox to prepare this reply." }, { status: 503 });
    try {
      const folderPath = await resolveFolderPath(client, reply.folder);
      const lock = await client.getMailboxLock(folderPath, { readOnly: true, acquireTimeout: 8_000 });
      try {
        const original = await client.fetchOne(String(reply.uid), { uid: true, envelope: true, source: true }, { uid: true });
        if (original === false || !original || !original.source) return NextResponse.json({ error: "The original email could not be found." }, { status: 404 });
        const replyTo = original.envelope?.replyTo?.length ? original.envelope.replyTo : original.envelope?.from;
        recipient = replyTo?.[0]?.address ?? "";
        const originalSubject = original.envelope?.subject ?? "";
        const replySubject = /^re\s*:/i.test(originalSubject) ? originalSubject : `Re: ${originalSubject || "(No subject)"}`;
        subject = requestedSubject || replySubject;
        inReplyTo = original.envelope?.messageId ?? undefined;
      } finally {
        lock.release();
      }
    } catch (error) {
      console.error("[email] Could not prepare message reply:", error);
      return NextResponse.json({ error: "Could not prepare this reply from the mailbox." }, { status: 503 });
    } finally {
      await client.logout().catch(() => undefined);
    }
  }

  if (!simpleEmailPattern.test(recipient)) return NextResponse.json({ error: "Enter a valid recipient email address." }, { status: 400 });
  let config;
  try { config = getMailboxConfig(); }
  catch { return NextResponse.json({ error: "The mailbox connection is not configured on the app server yet." }, { status: 503 }); }

  const from = { name: config.fromName, address: config.user };
  const message = {
    from,
    to: recipient,
    subject,
    text,
    ...(inReplyTo ? { inReplyTo, references: inReplyTo } : {}),
  };
  const composer = createTransport({ streamTransport: true, buffer: true, newline: "unix" });
  const smtp = createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpPort === 465,
    requireTLS: config.smtpPort !== 465,
    auth: { user: config.user, pass: config.pass },
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 30_000,
  });

  try {
    const prepared = await composer.sendMail(message);
    const chunks: Buffer[] = [];
    for await (const chunk of prepared.message) {
      if (Buffer.isBuffer(chunk)) chunks.push(chunk);
      else if (typeof chunk === "string") chunks.push(Buffer.from(chunk));
      else if (chunk instanceof Uint8Array) chunks.push(Buffer.from(Array.from(chunk)));
    }
    const raw = Buffer.concat(chunks);
    await smtp.sendMail({ envelope: { from: config.user, to: [recipient] }, raw });

    // Store a copy in the mailbox's Sent folder so it is visible in webmail and in this page.
    const imap = await connectMailbox();
    try {
      const sentPath = await resolveFolderPath(imap, "sent");
      await imap.append(sentPath, raw, ["\\Seen"], new Date());
    } catch (error) {
      console.error("[email] Message sent, but saving its Sent copy failed:", error);
    } finally {
      await imap.logout().catch(() => undefined);
    }

    return NextResponse.json({ sent: true });
  } catch (error) {
    console.error("[email] Could not send message:", error);
    return NextResponse.json({ error: "Could not send this email. Confirm the SMTP settings and mailbox password." }, { status: 502 });
  } finally {
    composer.close();
    smtp.close();
  }
}
