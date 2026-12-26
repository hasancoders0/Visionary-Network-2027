import { getSiteSettings } from "@/lib/site/settings";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { siteOrigin } from "@/lib/seo/public-seo";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings().catch(() => null);
  return {
    metadataBase: new URL(siteOrigin()),
    title: { default: settings?.defaultSeoTitle || "Visionary Network | Digital Services", template: "%s | " + (settings?.siteTitle || "Visionary Network") },
    description: settings?.defaultSeoDescription || "Websites, web applications, SEO, and digital marketing.",
    icons: { icon: settings?.faviconUrl || "/assets/favicon.svg" },
    openGraph: { title: settings?.defaultSeoTitle || "Visionary Network", description: settings?.defaultSeoDescription || undefined, ...(settings?.openGraphImageUrl ? { images: [settings.openGraphImageUrl] } : {}) }
  };
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={inter.variable + " " + plusJakarta.variable + " h-full antialiased"}>
      <body className="min-h-full font-body">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
