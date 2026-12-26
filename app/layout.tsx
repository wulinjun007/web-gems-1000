import type { Metadata } from "next";
import { SITE_COPY, SITE_CONFIG } from "@/lib/site-config";
import { SiteShell } from "@/components/SiteShell";
import "@fontsource-variable/roboto";
import "./globals.css";
import "@/components/v2/v2.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: SITE_COPY.zh.metaTitle,
    template: `%s · ${SITE_CONFIG.name}`,
  },
  description: SITE_COPY.zh.description,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: SITE_COPY.zh.metaTitle,
    description: SITE_COPY.zh.tagline,
    images: [{ url: "/og-card.jpg", width: 1200, height: 630, alt: "WEB GEMS · 全球精品网站 1000 · 可视化画廊" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_COPY.zh.metaTitle,
    description: SITE_COPY.zh.tagline,
    images: ["/og-card.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" data-scheme="v2" data-v2-theme="dark" suppressHydrationWarning>
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
