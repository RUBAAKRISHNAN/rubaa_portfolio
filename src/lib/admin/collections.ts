/**
 * Field definitions for the simple "collection" modules in the dashboard
 * (skills, education, experience, certifications, social links). Shared by the
 * generic editor UI (client) and the Server Actions (validation via schemaKey).
 */
import { ICON_SLUGS } from "@/lib/tech-icons";

export type FieldType = "text" | "textarea" | "url" | "select" | "tags" | "checkbox";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  help?: string;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  full?: boolean;
  datalist?: string[];
}

export type CollectionKey = "skills" | "education" | "experience" | "certifications" | "social_links";

export interface CollectionDef {
  key: CollectionKey;
  table: CollectionKey;
  title: string;
  singular: string;
  description: string;
  fields: FieldDef[];
  primary: string;
  secondary: (item: Record<string, unknown>) => string;
  defaults: Record<string, unknown>;
  filter?: { field: string; label: string; options: Array<{ value: string; label: string }> };
}

const visibleField: FieldDef = { name: "is_visible", label: "Visible on the public site", type: "checkbox", full: true };

const SKILL_CATEGORIES = [
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "database", label: "Database" },
  { value: "programming", label: "Programming" },
  { value: "tools", label: "Tools" },
  { value: "other", label: "Other" },
];

const EXPERIENCE_KINDS = [
  { value: "internship", label: "Internship" },
  { value: "job", label: "Job" },
  { value: "freelance", label: "Freelance" },
  { value: "achievement", label: "Achievement" },
  { value: "volunteer", label: "Volunteering" },
  { value: "other", label: "Other milestone" },
];

const join = (...parts: unknown[]) => parts.filter((p) => typeof p === "string" && p).join(" · ");

export const COLLECTIONS: Record<CollectionKey, CollectionDef> = {
  skills: {
    key: "skills",
    table: "skills",
    title: "Skills",
    singular: "skill",
    description: "Technologies shown in the Skills section, grouped by category. No proficiency scores — just what you use.",
    primary: "name",
    secondary: (i) => SKILL_CATEGORIES.find((c) => c.value === i.category)?.label ?? String(i.category),
    defaults: { name: "", category: "frontend", icon: "", is_visible: true },
    filter: { field: "category", label: "Category", options: SKILL_CATEGORIES },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, placeholder: "e.g. TypeScript" },
      { name: "category", label: "Category", type: "select", options: SKILL_CATEGORIES },
      {
        name: "icon",
        label: "Icon",
        type: "text",
        placeholder: "auto",
        help: "Leave empty to match automatically by name, or pick an icon slug.",
        datalist: ICON_SLUGS,
      },
      visibleField,
    ],
  },
  education: {
    key: "education",
    table: "education",
    title: "Education",
    singular: "education entry",
    description: "Degrees and schooling. The first visible entry also appears in the About section.",
    primary: "institution",
    secondary: (i) => join(i.degree, i.field, i.grade),
    defaults: { institution: "", degree: "", field: "", location: "", start_label: "", end_label: "", grade: "", description: "", is_visible: true },
    fields: [
      { name: "institution", label: "Institution", type: "text", required: true, full: true },
      { name: "degree", label: "Degree", type: "text", required: true, placeholder: "e.g. B.E." },
      { name: "field", label: "Field of study", type: "text" },
      { name: "location", label: "Location", type: "text" },
      { name: "grade", label: "Grade / CGPA", type: "text", placeholder: "e.g. CGPA 8.14" },
      { name: "start_label", label: "Start", type: "text", placeholder: "e.g. 2021" },
      { name: "end_label", label: "End", type: "text", placeholder: "e.g. 2025 or Present" },
      { name: "description", label: "Description", type: "textarea", full: true },
      visibleField,
    ],
  },
  experience: {
    key: "experience",
    table: "experience",
    title: "Experience",
    singular: "experience entry",
    description: "Internships, jobs, freelance work and achievements. Shown in the About section.",
    primary: "title",
    secondary: (i) => join(EXPERIENCE_KINDS.find((k) => k.value === i.kind)?.label, i.organization),
    defaults: { kind: "internship", title: "", organization: "", location: "", start_label: "", end_label: "", description: "", highlights: [], url: "", is_visible: true },
    filter: { field: "kind", label: "Type", options: EXPERIENCE_KINDS },
    fields: [
      { name: "kind", label: "Type", type: "select", options: EXPERIENCE_KINDS },
      { name: "title", label: "Title / role", type: "text", required: true },
      { name: "organization", label: "Organization", type: "text" },
      { name: "location", label: "Location", type: "text" },
      { name: "start_label", label: "Start", type: "text", placeholder: "e.g. Jun 2025" },
      { name: "end_label", label: "End", type: "text", placeholder: "e.g. Aug 2025 or Present" },
      { name: "description", label: "Description", type: "textarea", full: true },
      { name: "highlights", label: "Highlights", type: "tags", full: true, help: "Press Enter after each item." },
      { name: "url", label: "Link", type: "url", full: true, placeholder: "https://" },
      visibleField,
    ],
  },
  certifications: {
    key: "certifications",
    table: "certifications",
    title: "Certifications",
    singular: "certification",
    description: "Courses and certificates. Shown in the About section.",
    primary: "name",
    secondary: (i) => join(i.issuer, i.issued_label),
    defaults: { name: "", issuer: "", issued_label: "", credential_id: "", credential_url: "", description: "", is_visible: true },
    fields: [
      { name: "name", label: "Certificate name", type: "text", required: true, full: true },
      { name: "issuer", label: "Issuer", type: "text" },
      { name: "issued_label", label: "Issued", type: "text", placeholder: "e.g. Mar 2025" },
      { name: "credential_id", label: "Credential ID", type: "text" },
      { name: "credential_url", label: "Credential URL", type: "url", placeholder: "https://" },
      { name: "description", label: "Description", type: "textarea", full: true },
      visibleField,
    ],
  },
  social_links: {
    key: "social_links",
    table: "social_links",
    title: "Social links",
    singular: "social link",
    description: "Additional profiles (LeetCode, X, Dev.to…). GitHub and LinkedIn are set on the Profile page.",
    primary: "label",
    secondary: (i) => String(i.url ?? ""),
    defaults: { platform: "", label: "", url: "", is_visible: true },
    fields: [
      { name: "platform", label: "Platform", type: "text", required: true, placeholder: "e.g. leetcode" },
      { name: "label", label: "Display label", type: "text", placeholder: "e.g. LeetCode" },
      { name: "url", label: "URL", type: "url", required: true, full: true, placeholder: "https://" },
      visibleField,
    ],
  },
};
