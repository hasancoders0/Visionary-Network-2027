import type { ReactNode } from "react";

export const metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <main className="min-h-screen bg-slate-50">{children}</main>;
}
