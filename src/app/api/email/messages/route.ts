import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { addressText, connectMailbox, isEmailFolder, parseEmailSource, plainTextFromHtml, resolveFolderPath } from "@/lib/email/mailbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireEmailAdmin() {
  const user = await getAuthenticatedUser();
  if (!user) return { response: NextResponse.json({ error: "Please sign in to access email." }, { status: 401 }) };
  if (user.role !== "ADMIN") return { response: NextResponse.json({ error: "Only administrators can access the shared inquiries mailbox." }, { status: 403 }) };
  return { response: null };
}

export async function GET(request: Request) {
  const access = await requireEmailAdmin();
  if (access.response) return access.response;
  const url = new URL(request.url);
  const folderValue = url.searchParams.get("folder") ?? "inbox";
  if (!isEmailFolder(folderValue)) return NextResponse.json({ error: "Choose a valid mailbox folder." }, { status: 400 });
  const uidValue = url.searchParams.get("uid");
  const client = await connectMailbox().catch((error: unknown) => {
    console.error("[email] Could not connect to the inquiries mailbox:", error);
    return null;
  });
  if (!client) return NextResponse.json({ error: "Could not connect to the mailbox. Check its server settings and password." }, { status: 503 });

  try {
    const path = await resolveFolderPath(client, folderValue);
    const lock = await client.getMailboxLock(path, { readOnly: !uidValue, acquireTimeout: 8_000 });
    try {
      if (uidValue) {
        if (!/^\d+$/.test(uidValue)) return NextResponse.json({ error: "Invalid message identifier." }, { status: 400 });
        const message = await client.fetchOne(uidValue, { uid: true, envelope: true, flags: true, internalDate: true, source: true }, { uid: true });
        if (!message || !message.source) return NextResponse.json({ error: "This email could not be found in the selected folder." }, { status: 404 });
        const unread = !message.flags?.has("\\Seen");
        if (unread) await client.messageFlagsAdd(uidValue, ["\\Seen"], { uid: true });
        const parsed = await parseEmailSource(message.source);
        const body = parsed.text?.trim() || (parsed.html ? plainTextFromHtml(parsed.html) : "This email has no readable text body.");
        return NextResponse.json({ message: {
          uid: message.uid,
          folder: folderValue,
          subject: message.envelope?.subject ?? parsed.subject ?? "(No subject)",
          from: addressText(message.envelope?.from),
          to: addressText(message.envelope?.to),
          date: (message.internalDate ?? message.envelope?.date ?? parsed.date ?? new Date()).toString(),
          body,
          unread: false,
          messageId: message.envelope?.messageId ?? null,
          attachments: (parsed.attachments ?? []).map((attachment, index) => ({ index, filename: attachment.filename || `attachment-${index + 1}`, contentType: attachment.mimeType || "application/octet-stream", size: attachment.content ? (typeof attachment.content === "string" ? Buffer.byteLength(attachment.content) : attachment.content.byteLength) : 0 })),
        } }, { headers: { "Cache-Control": "no-store" } });
      }

      const cursorValue = url.searchParams.get("before");
      const cursor = cursorValue && /^\d+$/.test(cursorValue) ? Number(cursorValue) : Number.POSITIVE_INFINITY;
      const messageFields = { uid: true, envelope: true, flags: true, internalDate: true } as const;
      let messages: Awaited<ReturnType<typeof client.fetchAll>> = [];
      let hasMore = false;
      if (folderValue === "starred") {
        const searchResult = await client.search({ flagged: true }, { uid: true });
        const matchingUids = (Array.isArray(searchResult) ? searchResult : []).filter((uid) => uid < cursor);
        const pageUids = matchingUids.slice(-51);
        hasMore = pageUids.length > 50;
        const selectedUids = pageUids.slice(-50).reverse();
        messages = selectedUids.length ? await client.fetchAll(selectedUids, messageFields, { uid: true }) : [];
      } else {
        const windowSize = 1000;
        const uidNext = client.mailbox && client.mailbox.uidNext ? client.mailbox.uidNext : 1;
        let upperUid = Number.isFinite(cursor) ? cursor - 1 : uidNext - 1;
        let lowerUid = Math.max(1, upperUid - windowSize + 1);
        const batches = new Map<number, (typeof messages)[number]>();
        for (let batch = 0; batch < 8 && upperUid >= 1; batch++) {
          const found = await client.fetchAll(`${lowerUid}:${upperUid}`, messageFields, { uid: true });
          for (const message of found) if (message.uid < cursor) batches.set(message.uid, message);
          if (batches.size >= 50 || lowerUid === 1) break;
          upperUid = lowerUid - 1;
          lowerUid = Math.max(1, upperUid - windowSize + 1);
        }
        const page = [...batches.values()].sort((a, b) => b.uid - a.uid);
        hasMore = page.length > 50 || lowerUid > 1;
        messages = page.slice(0, 50);
      }
      const ordered = messages.sort((a, b) => b.uid - a.uid).map((message) => ({
        uid: message.uid,
        subject: message.envelope?.subject ?? "(No subject)",
        from: addressText(message.envelope?.from),
        to: addressText(message.envelope?.to),
        date: (message.internalDate ?? message.envelope?.date ?? new Date()).toString(),
        unread: !message.flags?.has("\\Seen"),
        starred: Boolean(message.flags?.has("\\Flagged")),
      }));
      return NextResponse.json({ messages: ordered, hasMore, nextCursor: ordered.at(-1)?.uid ?? null }, { headers: { "Cache-Control": "no-store" } });
    } finally {
      lock.release();
    }
  } catch (error) {
    console.error("[email] Could not read mailbox messages:", error);
    const message = error instanceof Error && error.message.includes("folder was not found") ? error.message : "Could not read this mailbox folder.";
    return NextResponse.json({ error: message }, { status: 503, headers: { "Cache-Control": "no-store" } });
  } finally {
    await client.logout().catch(() => undefined);
  }
}
