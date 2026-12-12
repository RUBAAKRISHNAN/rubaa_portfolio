"use client";

import { ArrowDown, ArrowUp, Copy, ExternalLink, Loader2, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteProject, duplicateProject, moveItem, setProjectFlags } from "@/app/admin/actions";
import { IconButton } from "@/components/admin/collection-manager";
import { useFeedback, useResultToast } from "@/components/admin/feedback";
import { ProjectCover } from "@/components/site/project-cover";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

type Row = Omit<Project, "images"> & { image_count: number };

export function ProjectsTable({ projects }: { projects: Row[] }) {
  const router = useRouter();
  const { confirm } = useFeedback();
  const showResult = useResultToast();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");
  const [category, setCategory] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  const categories = useMemo(() => Array.from(new Set(projects.map((p) => p.category))).sort(), [projects]);
  const filtered = projects.filter((p) => {
    if (status !== "all" && p.status !== status) return false;
    if (category !== "all" && p.category !== category) return false;
    const q = query.trim().toLowerCase();
    return !q || [p.title, p.summary, p.category, ...p.tech_stack].some((s) => s.toLowerCase().includes(q));
  });
  const canReorder = !query && status === "all" && category === "all";

  const run = (id: string, fn: () => Promise<{ ok: boolean; message?: string; error?: string }>, quiet = false) => {
    setBusy(id);
    start(async () => {
      const res = await fn();
      if (!quiet || !res.ok) showResult(res);
      setBusy(null);
      router.refresh();
    });
  };

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-subtle" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, category or technology…" className="input pl-10" aria-label="Search projects" />
        </div>
        <div className="flex gap-3">
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="input lg:w-40" aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input lg:w-44" aria-label="Filter by category">
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="panel overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-fg-muted">
            {projects.length === 0 ? "No projects yet." : "No projects match these filters."}
            {projects.length === 0 && (
              <div>
                <Link href="/admin/projects/new" className="btn btn-primary btn-sm mt-4">
                  <Plus size={15} /> Create your first project
                </Link>
              </div>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {filtered.map((p, i) => {
              const isBusy = busy === p.id;
              return (
                <li key={p.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                  <Link href={`/admin/projects/${p.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                    <ProjectCover project={p} className="aspect-video w-24 shrink-0 rounded-lg" sizes="96px" />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate font-medium text-white">
                        {p.title}
                        {p.is_featured && <Star size={13} className="shrink-0 fill-amber-300 text-amber-300" aria-label="Featured" />}
                      </p>
                      <p className="truncate text-xs text-fg-subtle">
                        {p.category} · {p.tech_stack.slice(0, 4).join(", ")}
                        {p.image_count > 0 && ` · ${p.image_count} screenshot${p.image_count > 1 ? "s" : ""}`}
                      </p>
                    </div>
                  </Link>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => run(p.id, () => setProjectFlags(p.id, { status: p.status === "published" ? "draft" : "published" }))}
                      className={cn(
                        "mr-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        p.status === "published" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20" : "border-white/15 text-fg-muted hover:text-white",
                      )}
                      title={p.status === "published" ? "Click to unpublish" : "Click to publish"}
                    >
                      {p.status === "published" ? "Published" : "Draft"}
                    </button>
                    {isBusy && <Loader2 size={15} className="mr-1 animate-spin text-fg-muted" />}
                    {canReorder && (
                      <>
                        <IconButton label="Move up" disabled={i === 0 || isBusy} onClick={() => run(p.id, () => moveItem("projects", p.id, "up"), true)}>
                          <ArrowUp size={15} />
                        </IconButton>
                        <IconButton label="Move down" disabled={i === filtered.length - 1 || isBusy} onClick={() => run(p.id, () => moveItem("projects", p.id, "down"), true)}>
                          <ArrowDown size={15} />
                        </IconButton>
                      </>
                    )}
                    <IconButton label={p.is_featured ? "Remove from featured" : "Mark as featured"} disabled={isBusy} onClick={() => run(p.id, () => setProjectFlags(p.id, { is_featured: !p.is_featured }))}>
                      <Star size={15} className={p.is_featured ? "fill-amber-300 text-amber-300" : ""} />
                    </IconButton>
                    <IconButton label="Duplicate" disabled={isBusy} onClick={() => run(p.id, () => duplicateProject(p.id))}>
                      <Copy size={15} />
                    </IconButton>
                    {p.status === "published" && (
                      <a href={`/projects/${p.slug}`} target="_blank" rel="noopener noreferrer" title="View on site" aria-label="View on site" className="grid h-8 w-8 place-items-center rounded-lg text-fg-muted hover:bg-white/[0.07] hover:text-white">
                        <ExternalLink size={15} />
                      </a>
                    )}
                    <Link href={`/admin/projects/${p.id}`} title="Edit" aria-label="Edit" className="grid h-8 w-8 place-items-center rounded-lg text-fg-muted hover:bg-white/[0.07] hover:text-white">
                      <Pencil size={15} />
                    </Link>
                    <IconButton
                      label="Delete"
                      danger
                      disabled={isBusy}
                      onClick={async () => {
                        if (await confirm({ title: "Delete project?", body: `"${p.title}" and its images will be permanently deleted.`, confirmLabel: "Delete project", destructive: true })) {
                          run(p.id, () => deleteProject(p.id));
                        }
                      }}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {!canReorder && projects.length > 1 && <p className="mt-3 text-xs text-fg-subtle">Clear search and filters to reorder projects.</p>}
    </>
  );
}
