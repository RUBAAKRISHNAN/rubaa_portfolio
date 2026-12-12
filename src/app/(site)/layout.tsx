import { BackgroundFx } from "@/components/site/background-fx";
import { Footer } from "@/components/site/footer";
import { MotionProvider } from "@/components/site/motion-provider";
import { Nav } from "@/components/site/nav";
import { ScrollToTop } from "@/components/site/scroll-to-top";
import { getPortfolioContent } from "@/lib/content";
import { getNavItems } from "@/lib/nav";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const content = await getPortfolioContent();
  const { profile, settings } = content;
  const navItems = getNavItems(content);

  return (
    <MotionProvider>
      <a
        href="#main"
        className="sr-only z-[100] rounded-full bg-white px-4 py-2 font-medium text-black focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <BackgroundFx enabled={settings.background_animation} intensity={settings.animation_intensity} highlight={settings.accent_highlight} />
      <div className="noise" aria-hidden="true" />
      <Nav items={navItems} name={profile.full_name} />
      <main id="main" className="relative z-[2]">
        {children}
      </main>
      <div className="relative z-[2]">
        <Footer profile={profile} settings={settings} navItems={navItems} />
      </div>
      <ScrollToTop />
    </MotionProvider>
  );
}
