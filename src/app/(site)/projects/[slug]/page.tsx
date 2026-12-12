import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GithubIcon, TechGlyph } from "@/components/icons";
import { RevealObserver } from "@/components/site/motion-provider";
import { ProjectCover } from "@/components/site/project-cover";
import { ProjectGallery } from "@/components/site/project-gallery";
import { getPortfolioContent, getProjectBySlug } from "@/lib/content";
import { mediaUrl } from "@/lib/env";
import { liveLinkLabel } from "@/lib/utils";

export const revalidate = 300;

export async function generateStaticParams() {
  const { projects } = await getPortfolioContent();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const found = await getProjectBySlug(slug);
  if (!found) return { title: "Project not found" };
  const { project } = found;
  const image = mediaUrl(project.thumbnail_path);
  return {
    title: project.title,
    description: project.summary || `${project.title} — ${project.category} project.`,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      title: project.title,
      description: project.summary,
      ...(image ? { images: [{ url: image, alt: project.title }] } : {}),
    },
  };
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-white/[0.07] py-10 md:grid-cols-12 md:gap-10" data-reveal>
      <h2 className="font-mono text-xs tracking-[0.22em] text-accent-3 uppercase md:col-span-3 md:pt-1">{title}</h2>
      <div className="md:col-span-9">{children}</div>
    </section>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-lg leading-relaxed text-white/85">
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="whitespace-pre-line">
          {para}
        </p>
      ))}
    </div>
  );
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const found = await getProjectBySlug(slug);
  if (!found) notFound();
  const { project, prev, next } = found;

  return (
    <article className="pt-32 pb-24 sm:pt-40">
      <div className="container-page">
        <Link href="/#projects" className="mb-10 inline-flex items-center gap-2 text-sm text-fg-muted transition-colors hover:text-white">
          <ArrowLeft size={16} aria-hidden="true" />
          All projects
        </Link>

        <header className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow mb-5" data-reveal>
              {project.category}
              {project.period && <span className="text-fg-subtle">· {project.period}</span>}
            </p>
            <h1 className="heading-xl text-gradient" data-reveal>
              {project.title}
            </h1>
            {project.summary && (
              <p className="mt-6 max-w-2xl text-xl leading-relaxed text-fg-muted" data-reveal>
                {project.summary}
              </p>
            )}
          </div>
          {(project.github_url || project.live_url) && (
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end" data-reveal>
              {project.live_url && (
                <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  {liveLinkLabel(project.live_url)}
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              )}
              {project.github_url && (
                <a href={project.github_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                  <GithubIcon size={17} />
                  Source code
                </a>
              )}
            </div>
          )}
        </header>

        <div className="ring-gradient mt-12 overflow-hidden rounded-[2rem]" data-reveal>
          <ProjectCover project={project} className="aspect-[2/1] w-full md:aspect-[16/5]" sizes="100vw" priority />
        </div>

        <div className="mt-6">
          {project.tech_stack.length > 0 && (
            <Block title="Tech stack">
              <ul className="flex flex-wrap gap-2.5">
                {project.tech_stack.map((t) => (
                  <li key={t} className="chip px-3.5 py-2 text-sm text-fg">
                    <TechGlyph name={t} size={15} colored />
                    {t}
                  </li>
                ))}
              </ul>
            </Block>
          )}
          {project.description && (
            <Block title="Overview">
              <Prose text={project.description} />
            </Block>
          )}
          {project.problem && (
            <Block title="Problem">
              <Prose text={project.problem} />
            </Block>
          )}
          {project.solution && (
            <Block title="Solution">
              <Prose text={project.solution} />
            </Block>
          )}
          {project.features.length > 0 && (
            <Block title="Key features">
              <ul className="grid gap-3 sm:grid-cols-2">
                {project.features.map((f) => (
                  <li key={f} className="panel flex gap-3 p-4 text-white/85">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[linear-gradient(135deg,var(--accent-3),var(--accent-2))]" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
            </Block>
          )}
          {project.architecture && (
            <Block title="Architecture">
              <Prose text={project.architecture} />
            </Block>
          )}
          {project.challenges && (
            <Block title="Challenges">
              <Prose text={project.challenges} />
            </Block>
          )}
          {project.images.length > 0 && (
            <Block title="Screenshots">
              <ProjectGallery
                images={project.images.map((img) => ({ id: img.id, src: mediaUrl(img.storage_path) ?? "", alt: img.alt || `${project.title} screenshot` }))}
              />
            </Block>
          )}
        </div>

        {prev && next && (
          <nav aria-label="More projects" className="mt-16 grid gap-4 border-t border-white/[0.07] pt-10 sm:grid-cols-2">
            <Link href={`/projects/${prev.slug}`} className="panel spotlight group p-6 transition-colors hover:border-white/20">
              <span className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-fg-subtle uppercase">
                <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" aria-hidden="true" /> Previous
              </span>
              <span className="mt-2 block font-display text-xl font-semibold text-white">{prev.title}</span>
            </Link>
            <Link href={`/projects/${next.slug}`} className="panel spotlight group p-6 text-right transition-colors hover:border-white/20">
              <span className="flex items-center justify-end gap-2 font-mono text-xs tracking-[0.2em] text-fg-subtle uppercase">
                Next <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
              <span className="mt-2 block font-display text-xl font-semibold text-white">{next.title}</span>
            </Link>
          </nav>
        )}
      </div>
      <RevealObserver />
    </article>
  );
}
