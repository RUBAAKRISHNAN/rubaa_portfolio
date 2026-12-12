import { describe, expect, it } from "vitest";
import {
  contactSchema,
  profileSchema,
  projectSchema,
  resumeRegisterSchema,
  settingsSchema,
  slugify,
  socialLinkSchema,
} from "@/lib/validation";
import { seedContent } from "@/lib/seed-content";

const validProject = {
  slug: "flowforge-ai",
  title: "FlowForge AI",
  summary: "A workflow automation platform.",
  description: "",
  category: "Full Stack",
  tech_stack: ["React", "React", " Node.js "],
  problem: "",
  solution: "",
  features: [],
  architecture: "",
  challenges: "",
  thumbnail_path: null,
  github_url: "",
  live_url: "",
  period: "",
  status: "published",
  is_featured: true,
  show_in_journey: false,
  sort_order: 10,
};

describe("contactSchema", () => {
  const base = { name: "Ada", email: "ada@example.com", subject: "Hello", message: "I would like to talk about a project." };

  it("accepts a valid message and trims fields", () => {
    const r = contactSchema.safeParse({ ...base, name: "  Ada  " });
    expect(r.success).toBe(true);
    expect(r.success && r.data.name).toBe("Ada");
  });

  it("rejects invalid email, short message and empty subject", () => {
    expect(contactSchema.safeParse({ ...base, email: "nope" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, message: "hi" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, subject: "   " }).success).toBe(false);
  });

  it("rejects a filled honeypot", () => {
    const r = contactSchema.safeParse({ ...base, website: "http://spam.example" });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues[0].path[0]).toBe("website");
  });

  it("enforces maximum lengths", () => {
    expect(contactSchema.safeParse({ ...base, message: "x".repeat(5001) }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, name: "x".repeat(101) }).success).toBe(false);
  });
});

describe("projectSchema", () => {
  it("accepts a valid project and de-duplicates/trims tags", () => {
    const r = projectSchema.safeParse(validProject);
    expect(r.success).toBe(true);
    expect(r.success && r.data.tech_stack).toEqual(["React", "Node.js"]);
  });

  it("rejects javascript: and relative URLs", () => {
    expect(projectSchema.safeParse({ ...validProject, github_url: "javascript:alert(1)" }).success).toBe(false);
    expect(projectSchema.safeParse({ ...validProject, live_url: "/relative" }).success).toBe(false);
    expect(projectSchema.safeParse({ ...validProject, live_url: "https://example.com" }).success).toBe(true);
  });

  it("rejects bad slugs and unsafe storage paths", () => {
    expect(projectSchema.safeParse({ ...validProject, slug: "Bad Slug" }).success).toBe(false);
    expect(projectSchema.safeParse({ ...validProject, slug: "-x" }).success).toBe(false);
    expect(projectSchema.safeParse({ ...validProject, thumbnail_path: "../etc/passwd" }).success).toBe(false);
    // Images bundled in public/projects are allowed; anything else that starts with "/" is not.
    expect(projectSchema.safeParse({ ...validProject, thumbnail_path: "/projects/ram-guardian/dashboard.png" }).success).toBe(true);
    for (const bad of ["/projects/../x.png", "/etc/passwd", "//evil.example/x.png", "/projects/a/b.svg", "/projects/a/../../x.png"]) {
      expect(projectSchema.safeParse({ ...validProject, thumbnail_path: bad }).success).toBe(false);
    }
    expect(projectSchema.safeParse({ ...validProject, thumbnail_path: "projects/..secret.png" }).success).toBe(false);
    expect(projectSchema.safeParse({ ...validProject, thumbnail_path: "projects/1f2e.webp" }).success).toBe(true);
    expect(projectSchema.safeParse({ ...validProject, thumbnail_path: "projects/a b.png" }).success).toBe(false);
  });

  it("only allows draft/published statuses", () => {
    expect(projectSchema.safeParse({ ...validProject, status: "archived" }).success).toBe(false);
  });
});

describe("profile & settings", () => {
  it("accepts the seed profile and settings", () => {
    expect(profileSchema.safeParse(seedContent.profile).success).toBe(true);
    expect(settingsSchema.safeParse(seedContent.settings).success).toBe(true);
  });

  it("allows empty optional LinkedIn/phone but validates when present", () => {
    const p = { ...seedContent.profile, linkedin_url: "", phone: "" };
    expect(profileSchema.safeParse(p).success).toBe(true);
    expect(profileSchema.safeParse({ ...p, linkedin_url: "linkedin.com/in/x" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...p, phone: "call me" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...p, phone: "+91 98765 43210" }).success).toBe(true);
  });

  it("validates and normalises hex colours", () => {
    const r = settingsSchema.safeParse({ ...seedContent.settings, accent_primary: "#3B82F6" });
    expect(r.success && r.data.accent_primary).toBe("#3b82f6");
    expect(settingsSchema.safeParse({ ...seedContent.settings, accent_primary: "blue" }).success).toBe(false);
  });
});

describe("misc schemas", () => {
  it("resume paths must live under resume/ and end in .pdf", () => {
    expect(resumeRegisterSchema.safeParse({ storage_path: "resume/2026-cv.pdf", file_name: "cv.pdf", publish: true }).success).toBe(true);
    expect(resumeRegisterSchema.safeParse({ storage_path: "media/cv.pdf", file_name: "cv.pdf", publish: true }).success).toBe(false);
    expect(resumeRegisterSchema.safeParse({ storage_path: "resume/../x.pdf", file_name: "x.pdf", publish: true }).success).toBe(false);
    expect(resumeRegisterSchema.safeParse({ storage_path: "resume/cv.exe", file_name: "cv.exe", publish: true }).success).toBe(false);
  });

  it("social links accept https and mailto only", () => {
    const base = { platform: "x", label: "X", is_visible: true, sort_order: 0 };
    expect(socialLinkSchema.safeParse({ ...base, url: "https://x.com/me" }).success).toBe(true);
    expect(socialLinkSchema.safeParse({ ...base, url: "mailto:me@example.com" }).success).toBe(true);
    expect(socialLinkSchema.safeParse({ ...base, url: "javascript:alert(1)" }).success).toBe(false);
  });

  it("slugify produces URL-safe slugs", () => {
    expect(slugify("Brain MRI Classification Research")).toBe("brain-mri-classification-research");
    expect(slugify("  Café — Déjà Vu!! ")).toBe("cafe-deja-vu");
    expect(slugify("x".repeat(200)).length).toBe(80);
  });
});
