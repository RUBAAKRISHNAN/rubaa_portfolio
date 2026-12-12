import { ImageResponse } from "next/og";
import { getPortfolioContent } from "@/lib/content";

export const alt = "Portfolio preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function OpengraphImage() {
  const { profile, settings } = await getPortfolioContent();
  const a = settings.accent_primary;
  const b = settings.accent_secondary;
  const c = settings.accent_highlight;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: `radial-gradient(circle at 80% 30%, ${b}55, transparent 45%), radial-gradient(circle at 15% 90%, ${a}44, transparent 50%), #070504`,
          color: "#e8ebf4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 24, letterSpacing: 6, color: c }}>
          <div style={{ width: 48, height: 2, background: c }} />
          PORTFOLIO
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 92, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>{profile.full_name}</div>
          <div
            style={{
              marginTop: 24,
              fontSize: 40,
              fontWeight: 600,
              backgroundImage: `linear-gradient(90deg, ${c}, ${a}, ${b})`,
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            {profile.title}
          </div>
          <div style={{ marginTop: 24, fontSize: 28, color: "#8f97ad", maxWidth: 900 }}>{settings.hero_subtitle || profile.tagline}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#5d667d" }}>
          <span>{profile.location}</span>
          <span>{profile.github_url.replace(/^https?:\/\//, "")}</span>
        </div>
      </div>
    ),
    size,
  );
}
