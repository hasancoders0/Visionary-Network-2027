"use client";

import { CalendarPage } from "@/components/calendar/calendar-page";
import { ChatPage } from "@/components/chat/chat-page";
import { EmailPage } from "@/components/email/email-page";
import { FollowUpsPage } from "@/components/follow-ups/follow-ups-page";

type AppPage = "calendar" | "chat" | "email" | "follow-ups" | "my-follow-ups";

export function DashboardAppPage({ page }: { page: AppPage }) {
  if (page === "calendar") return <CalendarPage/>;
  if (page === "chat") return <ChatPage/>;
  if (page === "email") return <EmailPage/>;
  return <FollowUpsPage personal={page === "my-follow-ups"}/>;
}
