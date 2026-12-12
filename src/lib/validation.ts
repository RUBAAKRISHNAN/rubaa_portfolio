import { z } from "zod";

// -----------------------------------------------------------------------------
// Primitives
// -----------------------------------------------------------------------------

const text = (max: number) => z.string().trim().max(max, `Must be ${max} characters or fewer`);
const required = (max: number, label = "This field") =>
  z.string().trim().min(1, `${label} is required`).max(max, `Must be ${max} characters or fewer`);

const isHttpUrl = (v: string) => {
  if (!/^https?:\/\//i.test(v)) return false;
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
};

/** Empty string or an absolute http(s) URL. */
export const optionalUrl = text(500).refine((v) => v === "" || isHttpUrl(v), "Enter a full URL starting with https://");
const optionalEmail = text(200).refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address");
const hexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour like #3b82f6").transform((v) => v.toLowerCase());
const tags = (maxItems: number, maxLen = 60) =>
  z.array(z.string().trim().min(1).max(maxLen)).max(maxItems, `At most ${maxItems} items`)
    .transform((list) => Array.from(new Set(list)));
const storagePath = z
  .string()
  .trim()
  .max(500)
  // A file in the Supabase "media" bucket, or an image bundled in public/projects or public/profile.
  .regex(/^(?:(projects|avatar)\/[A-Za-z0-9_.-]+|\/(?:projects\/[a-z0-9-]+|profile)\/[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|avif))$/, "Invalid file path")
  .refine((v) => !v.includes(".."), "Invalid file path");
const sortOrder = z.coerce.number().int().min(-100000).max(100000).default(0);

export const slugify = (input: string) =>
  input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

// -----------------------------------------------------------------------------
// Contact form
// -----------------------------------------------------------------------------

export const contactSchema = z.object({
  name: required(100, "Name"),
  email: z.string().trim().max(200).pipe(z.email("Enter a valid email address")),
  subject: required(150, "Subject"),
  message: z.string().trim().min(10, "Message should be at least 10 characters").max(5000, "Message is too long (5000 max)"),
  // Spam traps — "website" must stay empty; "startedAt" is when the form rendered.
  website: z.string().max(0).optional().default(""),
  startedAt: z.coerce.number().int().positive().optional(),
});
export type ContactInput = z.infer<typeof contactSchema>;

// -----------------------------------------------------------------------------
// Admin content
// -----------------------------------------------------------------------------

export const profileSchema = z.object({
  full_name: required(120, "Name"),
  title: required(120, "Title"),
  tagline: text(200),
  about: text(4000),
  interests: tags(12, 80),
  philosophy: text(2000),
  avatar_path: storagePath.nullable().or(z.literal("").transform(() => null)),
  email: optionalEmail,
  phone: text(40).refine((v) => v === "" || /^[+()\d\s.-]{6,40}$/.test(v), "Enter a valid phone number"),
  location: text(120),
  github_url: optionalUrl,
  linkedin_url: optionalUrl,
  open_to_work: z.boolean(),
});

export const settingsSchema = z.object({
  site_title: required(120, "Website title"),
  meta_description: text(300),
  hero_title: text(160),
  hero_subtitle: text(300),
  accent_primary: hexColor,
  accent_secondary: hexColor,
  accent_highlight: hexColor,
  background_animation: z.boolean(),
  animation_intensity: z.enum(["low", "medium", "high"]),
  show_projects: z.boolean(),
  show_journey: z.boolean(),
  show_resume_button: z.boolean(),
  show_social_links: z.boolean(),
});

export const projectSchema = z.object({
  slug: z.string().trim().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes").min(1, "Slug is required"),
  title: required(120, "Name"),
  summary: text(400),
  description: text(6000),
  category: required(60, "Category"),
  tech_stack: tags(30),
  problem: text(4000),
  solution: text(4000),
  features: tags(30, 300),
  architecture: text(4000),
  challenges: text(4000),
  thumbnail_path: storagePath.nullable().or(z.literal("").transform(() => null)),
  github_url: optionalUrl,
  live_url: optionalUrl,
  period: text(60),
  status: z.enum(["draft", "published"]),
  is_featured: z.boolean(),
  show_in_journey: z.boolean(),
  sort_order: sortOrder,
});
export type ProjectInput = z.infer<typeof projectSchema>;

export const projectImageSchema = z.object({
  project_id: z.uuid(),
  storage_path: storagePath,
  alt: text(200),
});

export const skillSchema = z.object({
  name: required(60, "Name"),
  category: z.enum(["frontend", "backend", "database", "programming", "tools", "other"]),
  icon: text(60),
  is_visible: z.boolean(),
  sort_order: sortOrder,
});

export const educationSchema = z.object({
  institution: required(160, "Institution"),
  degree: required(160, "Degree"),
  field: text(160),
  location: text(120),
  start_label: text(40),
  end_label: text(40),
  grade: text(60),
  description: text(2000),
  is_visible: z.boolean(),
  sort_order: sortOrder,
});

export const experienceSchema = z.object({
  kind: z.enum(["internship", "job", "freelance", "achievement", "volunteer", "other"]),
  title: required(160, "Title"),
  organization: text(160),
  location: text(120),
  start_label: text(40),
  end_label: text(40),
  description: text(3000),
  highlights: tags(12, 300),
  url: optionalUrl,
  is_visible: z.boolean(),
  sort_order: sortOrder,
});

export const certificationSchema = z.object({
  name: required(160, "Name"),
  issuer: text(160),
  issued_label: text(40),
  credential_id: text(120),
  credential_url: optionalUrl,
  description: text(2000),
  is_visible: z.boolean(),
  sort_order: sortOrder,
});

export const socialLinkSchema = z.object({
  platform: required(40, "Platform"),
  label: text(60),
  url: z.string().trim().max(500).refine((v) => isHttpUrl(v) || /^mailto:[^@\s]+@[^@\s]+$/i.test(v), "Enter a full https:// URL"),
  is_visible: z.boolean(),
  sort_order: sortOrder,
});

export const resumeRegisterSchema = z.object({
  storage_path: z.string().regex(/^resume\/[A-Za-z0-9_.-]+\.pdf$/, "Invalid resume path"),
  file_name: z.string().trim().min(1).max(200),
  publish: z.boolean(),
});

/** Turn Zod issues into a { field: message } map for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
