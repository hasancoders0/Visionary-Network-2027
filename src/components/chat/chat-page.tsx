"use client";

import { useState } from "react";
import { MessageCircle, Search, Users } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { EmptyState } from "@/components/shared/empty-state";

export function ChatPage() {
  const [search, setSearch] = useState("");
  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout icon={<MessageCircle size={18}/>} title="Chat" description="Keep project conversations and team messages together with the work they belong to." rightPanelBreakpoint="xl" rightPanelLabel="Selected conversation"
      leftPanel={<div className="min-h-[520px]"><div className="flex items-center justify-between"><h3 className="text-sm font-bold text-slate-900">Conversations</h3><span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">0</span></div><div className="relative mt-4"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-primary" placeholder="Search conversations"/></div><div className="mt-3"><p className="rounded-md bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">All messages</p><p className="px-3 py-5 text-center text-xs text-slate-400">No conversations yet.</p></div></div>}
      rightPanel={<div className="flex min-h-[520px] flex-col items-center justify-center text-center"><EmptyState icon={MessageCircle} title="Your conversations will appear here" description="Project and team messages will be grouped by conversation when chat is connected."/><div className="-mt-8 flex items-center gap-2 text-[11px] text-slate-400"><Users size={14}/>Private, role-aware conversations</div></div>}
    />
    <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Messaging is a preview workspace. Live messages, attachments, and notifications are not connected yet.</p>
  </div>;
}
