import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import CookieConsent from "./components/CookieConsent";
import { MotionProvider } from "./components/MotionProvider";
import AppShell from "./components/AppShell";
import DevtoolsGuard from "./components/DevtoolsGuard";
import ThemeBackground from "./components/ThemeBackground";
import { PortfolioContentProvider } from "./components/PortfolioContentProvider";
import { NavigationProvider } from "./components/NavigationContext";
import { SITE_URL, SITE_NAME, PRIMARY_NAME, NAME_VARIATIONS, getGlobalJsonLdGraph } from "@/app/lib/seoSchemas";
import serverFirebaseHelpers from "@/app/lib/firebaseServer";
import { getActiveThemeMode } from "@/app/lib/themeResolver";
import type { PortfolioContent } from "@/app/lib/types";

export const dynamic = "force-dynamic";

export async function generateViewport(): Promise<Viewport> {
  let themeColor = "#fdfbf7";
  try {
    const raw = (await serverFirebaseHelpers.getPortfolioContent()) as PortfolioContent | null;
    if (raw?.seoThemeColor && /^#[0-9a-fA-F]{3,8}$/.test(raw.seoThemeColor.trim())) {
      themeColor = raw.seoThemeColor.trim();
    }
  } catch {
    // keep default
  }
  return {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
    themeColor,
  };
}

export async function generateMetadata(): Promise<Metadata> {
  let raw: PortfolioContent | null = null;
  try {
    raw = (await serverFirebaseHelpers.getPortfolioContent()) as PortfolioContent | null;
  } catch {
    raw = null;
  }

  const defaultTitle = "Rahul Chakradhar | AI/ML Engineer & Full Stack Developer";
  const defaultDesc =
    "Portfolio of Rahul Chakradhar — AI/ML student, Full Stack Developer, and Creative Technologist building AI-powered digital products, web experiences, and innovative technology projects.";

  const title = raw?.seoTitle?.trim() || defaultTitle;
  const description = raw?.seoDescription?.trim() || defaultDesc;
  const canonicalUrl =
    raw?.seoCanonicalUrl && /^https?:\/\//i.test(raw.seoCanonicalUrl.trim())
      ? raw.seoCanonicalUrl.trim()
      : SITE_URL;
  const ogImage =
    raw?.seoOgImage && /^https?:\/\//i.test(raw.seoOgImage.trim())
      ? raw.seoOgImage.trim()
      : `${SITE_URL}/api/og`;
  const keywords = raw?.seoKeywords?.trim()
    ? raw.seoKeywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean)
    : [
        ...NAME_VARIATIONS,
        "AI Engineer",
        "Full Stack Developer",
        "AI/ML Engineer",
        "Software Developer",
        "Student Researcher",
        "Rahul Chakradhar Portfolio",
        "Next.js Portfolio",
        "React Engineer",
        "TypeScript Developer",
      ];

  const robotsStr = (raw?.seoRobots || "index, follow").toLowerCase();
  const shouldIndex = !robotsStr.includes("noindex");
  const shouldFollow = !robotsStr.includes("nofollow");
  const twitterCard =
    raw?.seoTwitterCard === "summary" ? "summary" : "summary_large_image";

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s | ${raw?.seoTitle?.trim() ? title.split("|")[0].trim() : SITE_NAME}`,
    },
    description,
    applicationName: SITE_NAME,
    authors: [{ name: PRIMARY_NAME, url: SITE_URL }],
    creator: PRIMARY_NAME,
    publisher: PRIMARY_NAME,
    keywords,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/api/favicon", type: "image/png" },
      ],
      apple: [{ url: "/favicon.ico" }],
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: canonicalUrl,
      locale: "en_US",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${PRIMARY_NAME} Portfolio`,
        },
      ],
    },
    twitter: {
      card: twitterCard,
      title,
      description,
      site: "@rahulchakradhar",
      creator: "@rahulchakradhar",
      images: [ogImage],
    },
    robots: {
      index: shouldIndex,
      follow: shouldFollow,
      googleBot: {
        index: shouldIndex,
        follow: shouldFollow,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    alternates: {
      canonical: canonicalUrl,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const globalJsonLd = getGlobalJsonLdGraph();
  let initialContent: PortfolioContent | null = null;
  try {
    const raw = (await serverFirebaseHelpers.getPortfolioContent()) as PortfolioContent | null;
    if (raw) {
      initialContent = JSON.parse(JSON.stringify(raw)) as PortfolioContent;
    }
  } catch (err) {
    console.error("RootLayout: failed to preload portfolio content:", err);
  }
  const initialThemeMode = getActiveThemeMode(initialContent?.themeConfig);

  return (
    <html
      lang="en"
      data-theme-mode={initialThemeMode}
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
        <Script id="theme-mode-init" strategy="beforeInteractive">
          {`(function(){try{var m=localStorage.getItem('portfolio_theme_mode');if(m==='popart'||m==='spatial'||m==='paper'){document.documentElement.dataset.themeMode=m;}}catch(e){}})();`}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(globalJsonLd) }}
        />
        <PortfolioContentProvider initialContent={initialContent}>
          <MotionProvider>
            <ThemeBackground />
            <DevtoolsGuard />
            <NavigationProvider>
              <AppShell>{children}</AppShell>
            </NavigationProvider>
            <CookieConsent />
          </MotionProvider>
        </PortfolioContentProvider>
      </body>
    </html>
  );
}
