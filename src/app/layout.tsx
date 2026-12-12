import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope, Unbounded } from "next/font/google";
import type { CSSProperties } from "react";
import { getPortfolioContent } from "@/lib/content";
import { getSiteUrl, mediaUrl } from "@/lib/env";
import "./globals.css";

const display = Unbounded({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-heading", display: "swap" });
const body = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-code", display: "swap" });

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { settings, profile } = await getPortfolioContent();
  const siteUrl = getSiteUrl();
  const avatar = mediaUrl(profile.avatar_path);
  return {
    metadataBase: new URL(siteUrl),
    title: { default: settings.site_title, template: `%s · ${profile.full_name}` },
    description: settings.meta_description,
    applicationName: settings.site_title,
    authors: [{ name: profile.full_name, url: profile.github_url || undefined }],
    creator: profile.full_name,
    keywords: [profile.full_name, profile.title, "Full Stack Developer", "React", "Node.js", "Portfolio", profile.location],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: siteUrl,
      siteName: settings.site_title,
      title: settings.site_title,
      description: settings.meta_description,
      locale: "en_IN",
      ...(avatar ? { images: [{ url: avatar, alt: profile.full_name }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: settings.site_title,
      description: settings.meta_description,
    },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: "#070504",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

/**
 * Runs before first paint: enables reveal animations only when the visitor
 * allows motion, and removes the hidden state if the JS bundle never boots.
 */
const motionBootstrap = `(function(){try{var d=document.documentElement;if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('motion-ok');setTimeout(function(){if(!d.dataset.motionReady){d.classList.remove('motion-ok')}},4000)}}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { settings } = await getPortfolioContent();
  const themeVars = {
    "--accent": settings.accent_primary,
    "--accent-2": settings.accent_secondary,
    "--accent-3": settings.accent_highlight,
  } as CSSProperties;

  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`} style={themeVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionBootstrap }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
