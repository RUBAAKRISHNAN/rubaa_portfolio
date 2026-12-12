import { About } from "@/components/site/about";
import { Contact } from "@/components/site/contact";
import { Hero } from "@/components/site/hero";
import { RevealObserver } from "@/components/site/motion-provider";
import { Projects } from "@/components/site/projects";
import { Skills } from "@/components/site/skills";
import { getPortfolioContent } from "@/lib/content";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export default async function HomePage() {
  const content = await getPortfolioContent();
  const { profile, settings } = content;
  const siteUrl = getSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.full_name,
    jobTitle: profile.title,
    url: siteUrl,
    ...(profile.email ? { email: `mailto:${profile.email}` } : {}),
    address: profile.location ? { "@type": "PostalAddress", addressRegion: profile.location } : undefined,
    sameAs: [profile.github_url, profile.linkedin_url].filter(Boolean),
    knowsAbout: content.skills.map((s) => s.name),
    alumniOf: content.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero profile={profile} settings={settings} hasResume={content.hasResume} />
      <About profile={profile} education={content.education} experience={content.experience} certifications={content.certifications} />
      <Skills skills={content.skills} />
      {settings.show_projects && <Projects projects={content.projects} />}
      <Contact profile={profile} settings={settings} socialLinks={content.socialLinks} />
      <RevealObserver />
    </>
  );
}
