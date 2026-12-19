import type { PortfolioContent, Project } from "./types";

/**
 * Bundled defaults, mirroring supabase/seed.sql. Used when Supabase is not
 * configured (or temporarily unreachable) so the public site always renders.
 * Only facts supplied by the owner are included — unknown fields stay empty.
 */

const project = (p: Partial<Project> & Pick<Project, "slug" | "title" | "summary" | "category" | "tech_stack" | "sort_order">): Project => ({
  id: `seed-${p.slug}`,
  description: "",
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
  is_featured: false,
  show_in_journey: false,
  images: [],
  ...p,
});

export const seedContent: PortfolioContent = {
  source: "seed",
  hasResume: true,
  profile: {
    full_name: "Rubaakrishnan K",
    title: "Full Stack Developer",
    tagline: "Building Digital Experiences Through Code and Creativity.",
    about:
      "I'm a Full Stack Developer passionate about building scalable web applications, interactive digital experiences, and practical software solutions. I enjoy working across frontend and backend technologies and transforming ideas into functional products.",
    interests: [
      "Scalable web applications",
      "Interactive digital experiences",
      "Practical software solutions",
      "Frontend & backend engineering",
    ],
    philosophy:
      "Start from the problem, keep the architecture simple, and ship something that genuinely works — then refine it.",
    avatar_path: "/profile/rubaakrishnan.jpg",
    email: "gtkrish1906@gmail.com",
    phone: "",
    location: "Tamil Nadu, India",
    github_url: "https://github.com/RUBAAKRISHNAN",
    linkedin_url: "",
    open_to_work: true,
  },
  settings: {
    site_title: "Rubaakrishnan K — Full Stack Developer",
    meta_description:
      "Portfolio of Rubaakrishnan K, a Full Stack Developer from Tamil Nadu, India, building scalable web applications with React, Node.js, Express and SQL/NoSQL databases.",
    hero_title: "Full Stack Developer",
    hero_subtitle: "Building Digital Experiences Through Code and Creativity.",
    accent_primary: "#ff7a3d",
    accent_secondary: "#ff3d7f",
    accent_highlight: "#ffc94d",
    background_animation: true,
    animation_intensity: "medium",
    show_projects: true,
    show_journey: true,
    show_resume_button: true,
    show_social_links: true,
  },
  skills: [
    ["HTML", "frontend", "html5"],
    ["CSS", "frontend", "css"],
    ["JavaScript", "frontend", "javascript"],
    ["React", "frontend", "react"],
    ["Node.js", "backend", "nodedotjs"],
    ["Express.js", "backend", "express"],
    ["REST APIs", "backend", "openapiinitiative"],
    ["PostgreSQL", "database", "postgresql"],
    ["MySQL", "database", "mysql"],
    ["MongoDB", "database", "mongodb"],
    ["SQL", "database", "sql"],
    ["JavaScript", "programming", "javascript"],
    ["Java (fundamentals)", "programming", "java"],
    ["Git", "tools", "git"],
    ["GitHub", "tools", "github"],
    ["VS Code", "tools", "vscode"],
  ].map(([name, category, icon], i) => ({
    id: `seed-skill-${i}`,
    name,
    category: category as PortfolioContent["skills"][number]["category"],
    icon,
    is_visible: true,
    sort_order: i * 10,
  })),
  education: [
    {
      id: "seed-edu-1",
      institution: "Velalar College of Engineering and Technology",
      degree: "B.E.",
      field: "Electronics and Communication Engineering",
      location: "Erode, Tamil Nadu",
      start_label: "",
      end_label: "",
      grade: "CGPA 8.14",
      description: "",
      is_visible: true,
      sort_order: 10,
    },
  ],
  experience: [],
  certifications: [],
  socialLinks: [],
  projects: [
    // Details below come from each project's own public README / npm entry.
    project({
      slug: "shieldlint",
      title: "ShieldLint",
      summary:
        "A security linter for Express.js: a VS Code extension that underlines risky code as you type, and a website that grades a file from A to F.",
      description:
        "Both the extension and the website use the same scanner. It parses code with Babel, works out the routes, middleware order and which variables hold request data (taint tracking), then runs 15 rules over it. The extension works offline and never uploads your code; the website scans through an Express API that is protected by websec-kit. It reads one file at a time, so no findings doesn't mean the code is safe.",
      category: "Developer Tool",
      tech_stack: ["TypeScript", "Babel", "VS Code API", "React", "Vite", "Express", "Zod", "Prisma", "PostgreSQL", "Vitest"],
      features: [
        "15 rules, including SQL and NoSQL injection, hard-coded secrets, insecure CORS and login routes without a rate limit",
        "Squiggles while you type, with a hover that explains what is wrong and why it is dangerous",
        "One-click Quick Fixes, plus Fix All for the fixes that are safe to apply together",
        "Website: paste or upload a file, get a grade, apply fixes and share the report with a link",
        "Published on the VS Code Marketplace",
        "GitHub Actions runs the tests on every push, including extension tests in a real VS Code",
      ],
      thumbnail_path: "/projects/shieldlint/web-scan.png",
      images: [
        { file: "vscode-hover.png", alt: "ShieldLint in VS Code explaining an SQL injection on hover" },
        { file: "vscode-quick-fix.png", alt: "ShieldLint Quick Fix menu in VS Code adding missing cookie flags" },
      ].map((img, i) => ({
        id: `seed-shieldlint-${i}`,
        project_id: "seed-shieldlint",
        storage_path: `/projects/shieldlint/${img.file}`,
        alt: img.alt,
        sort_order: (i + 1) * 10,
      })),
      github_url: "https://github.com/RUBAAKRISHNAN/shieldlint",
      live_url: "https://getshieldlint.vercel.app",
      is_featured: true,
      sort_order: 5,
    }),
    project({
      slug: "websec-kit",
      title: "WebSec Kit",
      summary:
        "Strong-default security middleware for Express: one call adds security headers, CORS, rate limiting, CSRF and input checks, in the right order.",
      description:
        "An open-source npm package that combines well-known security packages (helmet, cors, express-rate-limit, csrf-csrf, argon2, jose, zod, pino) behind a single websec() call with safe defaults. It fails closed: in production it refuses to start without strong secrets. Published as four packages from one monorepo; still in early 0.x development, so the API may change before 1.0.",
      category: "Open Source",
      tech_stack: ["TypeScript", "Node.js", "Express", "Zod", "Vitest"],
      features: [
        "One app.use(websec()) call adds security headers, CORS, rate limiting, body limits, input checks and CSRF protection",
        "Fails closed: refuses to start in production without strong session, CSRF and JWT secrets",
        "Optional browser helpers (@websec-kit/frontend): sanitizeHtml, secureFetch and safe links",
        "A CLI (@websec-kit/cli) with websec init and websec audit",
        "Built only from well-known packages, with no home-made cryptography",
      ],
      github_url: "https://github.com/RUBAAKRISHNAN/websec-kit",
      live_url: "https://www.npmjs.com/package/websec-kit",
      is_featured: true,
      sort_order: 10,
    }),
    project({
      slug: "student-management-system",
      title: "EduTrack — Student Management System",
      summary:
        "A full-stack student management system with role-based login, automatic SGPA/CGPA from marks, and PDF and Excel reports.",
      description:
        "Admins, teachers and students each get their own view: admins manage everything, teachers enter marks and download reports, and students see only their own profile and results. Marks are graded automatically and SGPA/CGPA are calculated from them. It works on desktop and phones.",
      category: "Full Stack",
      tech_stack: ["React", "Node.js", "Express", "MySQL", "JWT"],
      features: [
        "Role-based login for admin, teacher and student",
        "Student self sign-up, checked against the roll number, college email and date of birth on record",
        "Dashboard with KPI cards, charts, top performers and low-attendance alerts",
        "Automatic grades, SGPA and CGPA from internal (40) and external (60) marks",
        "PDF report cards, plus Excel (.xlsx) import and export with row-by-row error reporting",
        "Responsive layout with light and dark mode: tables on desktop, cards and bottom sheets on phones",
      ],
      thumbnail_path: "/projects/edutrack/sign-in.png",
      github_url: "https://github.com/RUBAAKRISHNAN/student-dashboard-management",
      live_url: "https://student-dashboard-management-seven.vercel.app",
      is_featured: true,
      sort_order: 20,
    }),
    project({
      slug: "ram-guardian",
      title: "RAM Guardian",
      summary:
        "A Chrome extension that frees memory from idle tabs (8 heavy tabs went from 1235 MB to 462 MB, −63%) and shares tabs across devices.",
      description:
        "It unloads idle tabs sooner as system memory fills up, never closes anything, and lets you keep any tab awake. Tabs can be sent between Chrome profiles and computers with a one-time code or QR code, backed by a Node.js / Express API with PostgreSQL.",
      category: "Browser Extension",
      tech_stack: ["TypeScript", "React", "Chrome APIs", "Vite", "Tailwind CSS", "Node.js", "Express", "Drizzle ORM", "PostgreSQL"],
      features: [
        "Measured saving: 8 heavy tabs went from 1235 MB to 462 MB of private memory (−63%), read from Windows process counters",
        "Adapts to memory pressure, from Normal up to Emergency mode",
        "Per-tab Keep awake; protected sites, pinned tabs and tabs playing audio are never touched",
        "Cross-device tab sharing with single-use, expiring, rate-limited codes stored as peppered hashes, plus a QR handoff",
        "Workspaces, a duplicate finder, analytics and a side panel",
        "121 unit tests, Playwright end-to-end tests and 22 scripted release scenarios in real Chrome",
      ],
      thumbnail_path: "/projects/ram-guardian/dashboard.png",
      images: [
        { file: "tab-manager.png", alt: "RAM Guardian Tab Manager listing unloaded and kept-awake tabs" },
        { file: "welcome.png", alt: "RAM Guardian first-run welcome screen" },
        { file: "settings.png", alt: "RAM Guardian settings page" },
      ].map((img, i) => ({
        id: `seed-ram-guardian-${i}`,
        project_id: "seed-ram-guardian",
        storage_path: `/projects/ram-guardian/${img.file}`,
        alt: img.alt,
        sort_order: (i + 1) * 10,
      })),
      github_url: "https://github.com/RUBAAKRISHNAN/ram-guardian",
      is_featured: true,
      sort_order: 30,
    }),
    project({
      slug: "brain-mri-classification",
      title: "Brain MRI Classification Research",
      summary: "Medical image classification research using ResNet-18 and Grad-CAM.",
      category: "Research",
      tech_stack: ["Python", "PyTorch", "ResNet-18", "Grad-CAM"],
      sort_order: 40,
    }),
  ],
};
