import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import { notoSansKr } from "./fonts";
import "./globals.css";
import { AuthSessionValidator } from "@/components/auth-session-validator";
import { HeaderAuth } from "@/components/header-auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { ToastContainer } from "@/components/toast";
import {
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_TITLE,
  SITE_KEYWORDS,
  SITE_OG_IMAGE_ALT,
  SITE_ORIGIN,
  SITE_SEARCH_PHRASE_VARIANTS,
} from "@/lib/seo";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_ORIGIN}/#website`,
      url: SITE_ORIGIN,
      name: "AWS Quiz KR",
      alternateName: [
        "AWS Quiz KR",
        "awsquizkr",
        "AWS 퀴즈 KR",
        ...SITE_SEARCH_PHRASE_VARIANTS,
      ],
      description: SITE_DEFAULT_DESCRIPTION,
      inLanguage: "ko-KR",
      publisher: { "@id": `${SITE_ORIGIN}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_ORIGIN}/#organization`,
      name: "AWS Quiz KR",
      url: SITE_ORIGIN,
      logo: `${SITE_ORIGIN}/logo.png`,
    },
    {
      "@type": "WebApplication",
      name: "AWS Quiz KR",
      url: SITE_ORIGIN,
      description: SITE_DEFAULT_DESCRIPTION,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web browser",
      browserRequirements: "Requires JavaScript. 한국어 UI.",
      inLanguage: "ko-KR",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "KRW",
      },
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: SITE_DEFAULT_TITLE,
    template: "%s | AWS Quiz KR",
  },
  description: SITE_DEFAULT_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  openGraph: {
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    url: SITE_ORIGIN,
    siteName: "AWS Quiz KR",
    locale: "ko_KR",
    type: "website",
    images: [
      {
        url: `${SITE_ORIGIN}/logo.png`,
        alt: SITE_OG_IMAGE_ALT,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION.slice(0, 200),
    images: {
      url: `${SITE_ORIGIN}/logo.png`,
      alt: SITE_OG_IMAGE_ALT,
    },
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.ico",
  },
  verification: {
    other: {
      "naver-site-verification": "5d2a1342267a275219e51b8bacc43f58feef2caf",
    },
  },
  other: {
    "google-adsense-account": "ca-pub-6105668975420119",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF7F1" },
    { media: "(prefers-color-scheme: dark)", color: "#1E1A17" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem('aws-quiz-theme');var d=t==='dark'||((!t||t==='system')&&matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-fg">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <AuthSessionValidator />
        <header className="sticky top-0 z-10 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border-default bg-header px-3 py-2 backdrop-blur-sm sm:px-4 sm:py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm font-semibold text-fg transition hover:text-primary-text sm:text-base">
              AWS Quiz KR
            </Link>
            <Link href="/pass-certifications" className="text-xs font-medium text-fg-muted transition hover:text-primary-text sm:text-sm">
              합격 인증
            </Link>
            <Link href="/exam" className="text-xs font-medium text-fg-muted transition hover:text-primary-text sm:text-sm">
              모의고사
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <ThemeToggle />
            <HeaderAuth />
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <ToastContainer />
        <Analytics />
      </body>
    </html>
  );
}
