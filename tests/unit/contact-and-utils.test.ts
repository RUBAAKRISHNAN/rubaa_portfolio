import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { clientIp, hashIp, looksLikeSpam, memoryRateLimit } from "@/lib/contact";
import { getNavItems } from "@/lib/nav";
import { BUNDLED_RESUME } from "@/lib/resume";
import { seedContent } from "@/lib/seed-content";
import { resolveTechIcon } from "@/lib/tech-icons";
import { formatBytes, hashString, initials, periodLabel, seededRandom } from "@/lib/utils";

describe("contact helpers", () => {
  it("rate-limits after the configured number of hits within the window", () => {
    const key = `test-${Math.random()}`;
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(memoryRateLimit(key, t + i, 3, 1000)).toBe(true);
    expect(memoryRateLimit(key, t + 10, 3, 1000)).toBe(false);
    // Window slides
    expect(memoryRateLimit(key, t + 2000, 3, 1000)).toBe(true);
  });

  it("hashes IPs deterministically without exposing them", () => {
    const h = hashIp("203.0.113.9");
    expect(h).toHaveLength(64);
    expect(h).not.toContain("203.0.113.9");
    expect(hashIp("203.0.113.9")).toBe(h);
    expect(hashIp("203.0.113.10")).not.toBe(h);
  });

  it("reads the client IP from proxy headers", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" }))).toBe("198.51.100.1");
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIp(new Headers())).toBe("unknown");
  });

  it("flags link-stuffed and BBCode spam", () => {
    const base = { name: "a", email: "a@b.co", subject: "s", website: "" };
    expect(looksLikeSpam({ ...base, message: "Check https://a https://b https://c https://d" })).toBe(true);
    expect(looksLikeSpam({ ...base, message: "[url=http://x]cheap[/url]" })).toBe(true);
    expect(looksLikeSpam({ ...base, message: "My portfolio is https://example.com — let's talk." })).toBe(false);
  });
});

describe("utils", () => {
  it("seeded random is deterministic", () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(hashString("flowforge-ai")).toBe(hashString("flowforge-ai"));
  });

  it("formats helpers", () => {
    expect(initials("Rubaakrishnan K")).toBe("RK");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(periodLabel("2021", "2025")).toBe("2021 — 2025");
    expect(periodLabel("", "")).toBe("");
  });

  it("resolves tech icons by name or slug", () => {
    expect(resolveTechIcon("Node.js")?.title).toBe("Node.js");
    expect(resolveTechIcon("anything", "react")?.title).toBe("React");
    expect(resolveTechIcon("VS Code")).toBeNull();
  });
});

describe("navigation", () => {
  it("only lists sections that will render", () => {
    expect(getNavItems(seedContent).map((i) => i.id)).toEqual(["home", "about", "skills", "projects", "contact"]);
    const hidden = { ...seedContent, settings: { ...seedContent.settings, show_projects: false } };
    expect(getNavItems(hidden).map((i) => i.id)).toEqual(["home", "about", "skills", "contact"]);
  });
});

describe("bundled resume", () => {
  it("points at a PDF that exists", () => {
    const file = path.resolve(import.meta.dirname, "../../public", `.${BUNDLED_RESUME.path}`);
    expect(readFileSync(file).subarray(0, 5).toString()).toBe("%PDF-");
  });
});

describe("seed parity", () => {
  it("bundled fallback content matches supabase/seed.sql", () => {
    const sql = readFileSync(path.resolve(import.meta.dirname, "../../supabase/seed.sql"), "utf8");
    for (const p of seedContent.projects) expect(sql).toContain(`'${p.slug}', '${p.title}'`);
    for (const s of seedContent.skills) expect(sql).toContain(`'${s.name}'`);
    expect(sql).toContain(seedContent.profile.email);
    expect(sql).toContain("CGPA 8.14");
  });

  it("only uses verified links and real screenshots for seed projects", () => {
    // Every link and image here was checked against the public GitHub profile:
    // screenshots come from the project's own repo or its live deployment.
    const verified: Record<string, { github_url: string; live_url: string; images: string[] }> = {
      shieldlint: {
        github_url: "https://github.com/RUBAAKRISHNAN/shieldlint",
        live_url: "https://getshieldlint.vercel.app",
        images: ["/projects/shieldlint/web-scan.png", "/projects/shieldlint/vscode-hover.png", "/projects/shieldlint/vscode-quick-fix.png"],
      },
      "websec-kit": {
        github_url: "https://github.com/RUBAAKRISHNAN/websec-kit",
        live_url: "https://www.npmjs.com/package/websec-kit",
        images: [],
      },
      "student-management-system": {
        github_url: "https://github.com/RUBAAKRISHNAN/student-dashboard-management",
        live_url: "https://student-dashboard-management-seven.vercel.app",
        images: ["/projects/edutrack/sign-in.png"],
      },
      "ram-guardian": {
        github_url: "https://github.com/RUBAAKRISHNAN/ram-guardian",
        live_url: "",
        images: ["/projects/ram-guardian/dashboard.png", "/projects/ram-guardian/tab-manager.png", "/projects/ram-guardian/welcome.png", "/projects/ram-guardian/settings.png"],
      },
    };
    const sql = readFileSync(path.resolve(import.meta.dirname, "../../supabase/seed.sql"), "utf8");
    for (const p of seedContent.projects) {
      const expected = verified[p.slug] ?? { github_url: "", live_url: "", images: [] };
      expect(p.github_url).toBe(expected.github_url);
      expect(p.live_url).toBe(expected.live_url);
      const images = [p.thumbnail_path, ...p.images.map((i) => i.storage_path)].filter(Boolean) as string[];
      expect(images).toEqual(expected.images);
      for (const value of [p.github_url, p.live_url, ...images]) {
        if (value) expect(sql).toContain(value);
      }
      for (const img of images) expect(existsSync(path.resolve(import.meta.dirname, "../../public", `.${img}`))).toBe(true);
    }
  });
});
