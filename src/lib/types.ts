export type SkillCategory = "frontend" | "backend" | "database" | "programming" | "tools" | "other";
export type ExperienceKind = "internship" | "job" | "freelance" | "achievement" | "volunteer" | "other";
export type AnimationIntensity = "low" | "medium" | "high";

export interface Profile {
  full_name: string;
  title: string;
  tagline: string;
  about: string;
  interests: string[];
  philosophy: string;
  avatar_path: string | null;
  email: string;
  phone: string;
  location: string;
  github_url: string;
  linkedin_url: string;
  open_to_work: boolean;
  updated_at?: string;
}

export interface ProjectImage {
  id: string;
  project_id: string;
  storage_path: string;
  alt: string;
  sort_order: number;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  tech_stack: string[];
  problem: string;
  solution: string;
  features: string[];
  architecture: string;
  challenges: string;
  thumbnail_path: string | null;
  github_url: string;
  live_url: string;
  period: string;
  status: "draft" | "published";
  is_featured: boolean;
  show_in_journey: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
  images: ProjectImage[];
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  icon: string;
  is_visible: boolean;
  sort_order: number;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  location: string;
  start_label: string;
  end_label: string;
  grade: string;
  description: string;
  is_visible: boolean;
  sort_order: number;
}

export interface Experience {
  id: string;
  kind: ExperienceKind;
  title: string;
  organization: string;
  location: string;
  start_label: string;
  end_label: string;
  description: string;
  highlights: string[];
  url: string;
  is_visible: boolean;
  sort_order: number;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  issued_label: string;
  credential_id: string;
  credential_url: string;
  description: string;
  is_visible: boolean;
  sort_order: number;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
  is_visible: boolean;
  sort_order: number;
}

export interface SiteSettings {
  site_title: string;
  meta_description: string;
  hero_title: string;
  hero_subtitle: string;
  accent_primary: string;
  accent_secondary: string;
  accent_highlight: string;
  background_animation: boolean;
  animation_intensity: AnimationIntensity;
  show_projects: boolean;
  show_journey: boolean;
  show_resume_button: boolean;
  show_social_links: boolean;
}

export interface ResumeMeta {
  id: string;
  file_name: string;
  storage_path: string;
  size_bytes: number;
  mime_type: string;
  is_published: boolean;
  uploaded_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "read" | "archived";
  email_status: "pending" | "sent" | "failed" | "not_configured";
  created_at: string;
}

export interface PortfolioContent {
  profile: Profile;
  settings: SiteSettings;
  projects: Project[];
  skills: Skill[];
  education: Education[];
  experience: Experience[];
  certifications: Certification[];
  socialLinks: SocialLink[];
  hasResume: boolean;
  /** "database" when loaded from Supabase, "seed" when using the bundled defaults. */
  source: "database" | "seed";
}
