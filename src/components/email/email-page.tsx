"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, FileText, Inbox, LoaderCircle, Mail, Paperclip, Plus, RefreshCw, Reply, Search, Send, Star, X } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

type EmailFolder = "inbox" | "starred" | "sent" | "drafts";
type EmailListItem = { uid: number; subject: string; from: string; to: string; date: string; unread: boolean; starred: boolean };
type EmailAttachment = { index: number; filename: string; contentType: string; size: number };
type EmailMessage = EmailListItem & { folder: EmailFolder; body: string; messageId: string | null; attachments: EmailAttachment[] };
type ListResult = { messages?: EmailListItem[]; hasMore?: boolean; nextCursor?: number | null; error?: string };

const folders: { id: EmailFolder; label: string; icon: typeof Inbox }[] = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "starred", label: "Starred", icon: Star },
  { id: "sent", label: "Sent", icon: Send },
  { id: "drafts", label: "Drafts", icon: FileText },
];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

function emailAddress(value: string) {
  return value.match(/<([^<>]+)>/)?.[1] ?? value;
}

async function readError(response: Response, fallback: string) {
  const result = await response.json().catch(() => ({})) as { error?: string };
  return result.error ?? fallback;
}

function EmailComposer({
  initialTo,
  initialSubject,
  initialText,
  replyReference,
  onClose,
  onSent,
}: {
  initialTo: string;
  initialSubject: string;
  initialText: string;
  replyReference?: { folder: EmailFolder; uid: number };
  onClose: () => void;
  onSent: () => void;
}) {
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [text, setText] = useState(initialText);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function sendEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, text, ...(replyReference ? { replyReference } : {}) }),
      });
      if (!response.ok) throw new Error(await readError(response, "Could not send email."));
      onSent();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send email.");
    } finally {
      setSending(false);
    }
  }

  return <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/45 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="email-composer-title" className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-lg border border-slate-200 bg-white shadow-2xl sm:rounded-lg">
      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 id="email-composer-title" className="font-heading text-base font-bold text-slate-900">{replyReference ? "Reply to email" : "New email"}</h2><button type="button" onClick={onClose} aria-label="Close composer" className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100"><X size={17}/></button></header>
      <form onSubmit={sendEmail} className="flex min-h-0 flex-1 flex-col">
        <div className="grid gap-3 border-b border-slate-100 px-5 py-4">
          <label className="grid grid-cols-[54px_1fr] items-center gap-2 text-xs font-semibold text-slate-500">To<input required type="email" value={to} onChange={(event) => setTo(event.target.value)} disabled={Boolean(replyReference)} className="h-9 min-w-0 border-b border-slate-200 bg-transparent text-sm text-slate-800 outline-none focus:border-primary disabled:text-slate-500" placeholder="name@example.com"/></label>
          <label className="grid grid-cols-[54px_1fr] items-center gap-2 text-xs font-semibold text-slate-500">Subject<input value={subject} onChange={(event) => setSubject(event.target.value)} className="h-9 min-w-0 border-b border-slate-200 bg-transparent text-sm text-slate-800 outline-none focus:border-primary" placeholder="Email subject"/></label>
        </div>
        <textarea autoFocus value={text} onChange={(event) => setText(event.target.value)} required className="min-h-56 flex-1 resize-y px-5 py-4 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400" placeholder="Write your message…"/>
        {error && <p role="alert" className="mx-5 mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>}
        <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-[11px] text-slate-500">Sending from inquiries@vnet-it.com</p><div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700">Cancel</button><button type="submit" disabled={sending} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover disabled:opacity-60">{sending ? <LoaderCircle size={14} className="animate-spin"/> : <Send size={14}/>}Send email</button></div></footer>
      </form>
    </section>
  </div>;
}

export function EmailPage() {
  const [folder, setFolder] = useState<EmailFolder>("inbox");
  const [messages, setMessages] = useState<EmailListItem[]>([]);
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [detailVersion, setDetailVersion] = useState(0);
  const [selectedMessage, setSelectedMessage] = useState<EmailMessage | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [replyReference, setReplyReference] = useState<{ folder: EmailFolder; uid: number } | undefined>();
  const [composerSeed, setComposerSeed] = useState({ to: "", subject: "", text: "" });
  const [sentNotice, setSentNotice] = useState("");
  const listRequestRef = useRef(0);

  const loadMessages = useCallback(async (targetFolder: EmailFolder, before?: number, append = false) => {
    const requestId = ++listRequestRef.current;
    let hasCachedMessages = false;
    setListLoading(true);
    setError("");
    if (!before && !append) {
      try {
        const cached = sessionStorage.getItem(`visionary-email-list:${targetFolder}`);
        if (cached) {
          const saved = JSON.parse(cached) as ListResult;
          if (Array.isArray(saved.messages)) {
            hasCachedMessages = true;
            setMessages(saved.messages);
            setHasMore(Boolean(saved.hasMore));
            setNextCursor(saved.nextCursor ?? null);
          } else setMessages([]);
        } else setMessages([]);
      } catch { setMessages([]); }
    }
    try {
      const query = new URLSearchParams({ folder: targetFolder });
      if (before) query.set("before", String(before));
      const response = await fetch(`/api/email/messages?${query}`, { cache: "no-store" });
      if (!response.ok) throw new Error(await readError(response, "Could not load this mailbox folder."));
      const result = await response.json() as ListResult;
      if (requestId !== listRequestRef.current) return;
      const batch = result.messages ?? [];
      setMessages((current) => append ? [...current, ...batch] : batch);
      setHasMore(Boolean(result.hasMore));
      setNextCursor(result.nextCursor ?? null);
      if (!before && !append) {
        try { sessionStorage.setItem(`visionary-email-list:${targetFolder}`, JSON.stringify({ messages: batch, hasMore: result.hasMore, nextCursor: result.nextCursor })); } catch { /* The mailbox still works when browser storage is unavailable. */ }
      }
    } catch (reason) {
      if (requestId === listRequestRef.current) {
        setError(reason instanceof Error ? reason.message : "Could not load this mailbox folder.");
        if (!append && !hasCachedMessages) {
          setHasMore(false);
          setNextCursor(null);
        }
      }
    } finally {
      if (requestId === listRequestRef.current) setListLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadMessages(folder); }, 0);
    return () => window.clearTimeout(timer);
  }, [folder, loadMessages]);

  useEffect(() => {
    if (selectedUid === null) return;
    let cancelled = false;
    const query = new URLSearchParams({ folder, uid: String(selectedUid) });
    void fetch(`/api/email/messages?${query}`, { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error(await readError(response, "Could not open this email."));
      const result = await response.json() as { message?: EmailMessage; error?: string };
      if (!result.message) throw new Error(result.error ?? "Could not open this email.");
      if (!cancelled) {
        setSelectedMessage(result.message);
        setMessages((current) => current.map((message) => message.uid === result.message!.uid ? { ...message, unread: false } : message));
        try {
          const cacheKey = `visionary-email-list:${folder}`;
          const cached = sessionStorage.getItem(cacheKey);
          if (cached) {
            const saved = JSON.parse(cached) as ListResult;
            if (Array.isArray(saved.messages)) sessionStorage.setItem(cacheKey, JSON.stringify({ ...saved, messages: saved.messages.map((message) => message.uid === result.message!.uid ? { ...message, unread: false } : message) }));
          }
        } catch { /* Read state remains current in the open mailbox if storage is unavailable. */ }
      }
    }).catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not open this email."); })
      .finally(() => { if (!cancelled) setDetailLoading(false); });
    return () => { cancelled = true; };
  }, [detailVersion, folder, selectedUid]);

  const visibleMessages = messages.filter((message) => `${message.subject} ${message.from} ${message.to}`.toLowerCase().includes(search.trim().toLowerCase()));

  function openComposer() {
    setReplyReference(undefined);
    setComposerSeed({ to: "", subject: "", text: "" });
    setComposerOpen(true);
    setSentNotice("");
  }

  function openReply() {
    if (!selectedMessage) return;
    setReplyReference({ folder, uid: selectedMessage.uid });
    setComposerSeed({ to: emailAddress(selectedMessage.from), subject: `Re: ${selectedMessage.subject.replace(/^re\s*:\s*/i, "")}`, text: `\n\n\n${selectedMessage.from} wrote:\n${selectedMessage.body.split("\n").map((line) => `> ${line}`).join("\n")}` });
    setComposerOpen(true);
    setSentNotice("");
  }

  function emailSent() {
    setComposerOpen(false);
    setReplyReference(undefined);
    setSentNotice("Email sent successfully. A copy is saved in Sent.");
    if (folder === "sent") void loadMessages("sent");
  }

  const messageListPanel = <div className="min-h-[520px]">
    <div className="space-y-3 border-b border-slate-100 pb-4">
      <div role="tablist" aria-label="Email folders" className="grid grid-cols-4 gap-1">{folders.map((item) => { const Icon = item.icon; return <button type="button" role="tab" key={item.id} onClick={() => { setSelectedUid(null); setSelectedMessage(null); setDetailLoading(false); setSearch(""); setFolder(item.id); }} aria-selected={folder === item.id} className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[11px] font-semibold transition ${folder === item.id ? "bg-blue-50 text-primary" : "text-slate-500 hover:bg-slate-50"}`}><Icon size={13}/>{item.label}</button>; })}</div>
      <div className="flex items-center gap-2"><label className="relative block min-w-0 flex-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-9 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-primary" placeholder="Search this folder" aria-label="Search email"/></label><button type="button" onClick={() => void loadMessages(folder)} aria-label="Refresh emails" title="Refresh" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:bg-slate-50"><RefreshCw size={14}/></button></div>
    </div>
    {error && <p role="alert" className="mt-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-800"><AlertCircle size={14} className="mt-0.5 shrink-0"/>{error}</p>}
    {sentNotice && <p role="status" className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">{sentNotice}</p>}
    {listLoading && messages.length === 0 ? <div className="flex min-h-72 items-center justify-center text-sm text-slate-500"><LoaderCircle size={16} className="mr-2 animate-spin"/>Loading mailbox…</div>
      : visibleMessages.length ? <div className="mt-3 divide-y divide-slate-100">{visibleMessages.map((message) => <button type="button" key={message.uid} onClick={() => { setDetailLoading(true); setSelectedMessage(null); setSelectedUid(message.uid); setDetailVersion((value) => value + 1); setSentNotice(""); }} className={`block w-full rounded-md px-3 py-3 text-left transition hover:bg-slate-50 ${selectedUid === message.uid ? "bg-blue-50/70" : ""}`}><span className="flex items-center justify-between gap-3"><span className={`min-w-0 truncate text-xs ${message.unread ? "font-bold text-slate-900" : "font-semibold text-slate-700"}`}>{message.from || "Unknown sender"}</span><span className="flex shrink-0 items-center gap-2">{message.starred && <Star size={12} className="fill-amber-400 text-amber-400"/>}<span className="text-[10px] text-slate-400">{formatDate(message.date)}</span></span></span><span className="mt-1 block truncate text-xs font-semibold text-slate-800">{message.subject}</span>{message.unread && <span className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold text-primary"><span className="size-1.5 rounded-full bg-primary"/>Unread</span>}</button>)}</div>
      : !error && <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center"><span className="flex size-10 items-center justify-center rounded-md bg-slate-50 text-slate-400"><Inbox size={18}/></span><h3 className="mt-3 text-sm font-bold text-slate-800">{search ? "No matching emails" : `${folders.find((item) => item.id === folder)?.label ?? "Folder"} is empty`}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{search ? "Try another sender or subject." : "Messages from inquiries@vnet-it.com will appear here."}</p></div>}
    {hasMore && nextCursor && <button type="button" disabled={listLoading} onClick={() => void loadMessages(folder, nextCursor, true)} className="mt-3 w-full rounded-md border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50">{listLoading ? "Loading…" : "Load older emails"}</button>}
  </div>;

  const messagePreviewPanel = detailLoading
    ? <div className="flex min-h-[520px] items-center justify-center text-sm text-slate-500"><LoaderCircle size={16} className="mr-2 animate-spin"/>Loading email…</div>
    : selectedMessage ? <div className="min-w-0 space-y-5">
        <div className="flex items-start justify-between gap-3"><h2 className="min-w-0 break-words font-heading text-lg font-bold leading-6 text-slate-950">{selectedMessage.subject}</h2><button type="button" onClick={openReply} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><Reply size={14}/>Reply</button></div>
        <div className="space-y-2 border-b border-slate-100 pb-4 text-xs"><p className="break-words"><span className="font-semibold text-slate-500">From</span><span className="ml-2 text-slate-800">{selectedMessage.from}</span></p><p className="break-words"><span className="font-semibold text-slate-500">To</span><span className="ml-2 text-slate-800">{selectedMessage.to || "inquiries@vnet-it.com"}</span></p><p className="text-slate-400">{formatDate(selectedMessage.date)}</p></div>
        <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap break-words font-sans text-sm leading-6 text-slate-700">{selectedMessage.body}</pre>
        {selectedMessage.attachments.length > 0 && <div className="border-t border-slate-100 pt-4"><p className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-800"><Paperclip size={14}/>Attachments</p><div className="space-y-2">{selectedMessage.attachments.map((attachment) => <a key={attachment.index} href={`/api/email/messages/${selectedMessage.uid}/attachments/${attachment.index}?folder=${folder}`} className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-700 transition hover:bg-slate-50"><span className="truncate">{attachment.filename}</span><span className="shrink-0 text-slate-400">{Math.max(1, Math.round(attachment.size / 1024))} KB</span></a>)}</div></div>}
      </div>
    : <div className="flex min-h-[520px] flex-col items-center justify-center text-center"><span className="flex size-10 items-center justify-center rounded-md bg-slate-50 text-slate-400"><Mail size={18}/></span><h2 className="mt-3 text-sm font-bold text-slate-800">Select an email</h2><p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Choose a message from the mailbox to read it and reply.</p></div>;

  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout
      icon={<Mail size={18}/>}
      title="Email"
      description="Read and reply to inquiries, and send new emails from your shared mailbox."
      headerAction={<button type="button" onClick={openComposer} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>Compose</button>}
      leftPanel={messagePreviewPanel}
      rightPanel={messageListPanel}
      rightPanelLabel="Mailbox message list"
      rightPanelClassName="flex flex-col"
      rightPanelBreakpoint="xl"
    />
    <p className="rounded-md border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500">Mailbox: inquiries@vnet-it.com · The shared mailbox is available to administrators only.</p>
    {composerOpen && <EmailComposer initialTo={composerSeed.to} initialSubject={composerSeed.subject} initialText={composerSeed.text} replyReference={replyReference} onClose={() => setComposerOpen(false)} onSent={emailSent}/>}
  </div>;
}
