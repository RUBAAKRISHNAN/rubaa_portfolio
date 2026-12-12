# Rubaakrishnan K — Portfolio

A cinematic, fully editable developer portfolio: an interactive 3D hero, smooth scroll-driven motion, project case-study pages, and a protected admin dashboard that controls every piece of content without touching code.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Three.js / React Three Fiber / Drei · GSAP + ScrollTrigger · Lenis · Supabase (Postgres, Auth, Storage) · Zod · Resend (email)

---

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in values — see docs/SETUP.md
npm run dev                  # http://localhost:3000
```

Without Supabase credentials the public site still runs on the bundled content in `src/lib/seed-content.ts`, and `/admin` shows setup instructions. Nothing pretends to work: the contact form reports that it is not configured, and the resume button stays hidden until a resume is published.

| Guide | What it covers |
| --- | --- |
| [docs/SETUP.md](docs/SETUP.md) | Supabase project, migrations, admin account, email delivery, local development |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel deployment, environment variables, custom domain, post-deploy checks |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server (compiles pages on demand, unminified: slow first loads are normal here) |
| `npm run preview` | Build and serve the production version locally: what visitors actually get, far faster |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run typecheck` | Route type generation + `tsc --noEmit` |
| `npm test` | Unit tests (Vitest): validation, spam/rate-limit logic, utilities, seed parity |
| `npm run test:rls` | Row Level Security suite against a throwaway local PostgreSQL (needs PostgreSQL 15+ binaries; set `PG_BIN` if they are not found) |
| `npm run test:e2e` | Browser smoke test against a running server (`BASE_URL`, default `http://localhost:3000`) using your installed Chrome/Edge |
| `npm run check` | lint + typecheck + unit tests + build |

## Project structure

```
src/
  app/
    (site)/                 public site — home + /projects/[slug]
    admin/                  dashboard (login, overview, profile, projects, skills, education,
                            experience, certifications, social, resume, messages, settings)
    admin/actions.ts        every write goes through these Server Actions
    api/contact/            contact form endpoint (validation, spam traps, rate limit, email)
    api/resume/             always redirects to the currently published resume
    sitemap.ts robots.ts opengraph-image.tsx icon.svg not-found.tsx
  components/
    site/                   public UI (hero, about, skills, projects, contact…)
    three/                  WebGL hero scene + lazy loader / CSS fallback
    admin/                  dashboard UI (forms, tables, uploads, dialogs, toasts)
  lib/                      content loading, Supabase clients, validation, auth helpers
  proxy.ts                  session refresh + /admin gate (Next 16 "proxy", formerly middleware)
supabase/
  migrations/               schema, constraints, indexes, RLS, storage buckets & policies
  seed.sql                  initial content (only facts you supplied)
  tests/                    RLS test suite + local Supabase shim
scripts/                    test-rls.mjs, smoke-e2e.mjs
```

## How it works

**Content flow.** Public pages are statically generated and revalidated every 5 minutes (ISR). Every admin save calls `revalidatePath("/", "layout")`, so changes appear on the live site on the next request. The public site reads with the anon key, and RLS returns only published projects and visible rows.

**Security model** (defence in depth):
1. `proxy.ts` sends signed-out visitors from `/admin/*` to the login page.
2. Each admin page and every Server Action re-verifies the user with `supabase.auth.getUser()` and checks `is_admin()` on the server.
3. RLS in Postgres enforces the same rule: only users listed in `public.admins` can write. Public sign-ups grant nothing.
4. All input is validated with Zod on the server, and database `CHECK` constraints back it up (URL schemes, colour formats, lengths).
5. Storage: the `media` bucket is public-read and admin-write, images only, 5 MB max. The `resumes` bucket is private, and only the published resume file can be read. Downloads use 2-minute signed URLs.
6. The service-role key is used only in `/api/contact`, server-side (the `server-only` import prevents client bundling).

**Contact form.** Zod validation, a honeypot field, a minimum fill time, a link-spam heuristic, a same-origin check, and rate limiting (in-memory per instance plus a durable per-IP-hash window in Postgres). Messages are stored in `contact_messages` and emailed through Resend. The visitor sees "delivered" only when Resend returns a message id. If email fails but the message was stored, they are told exactly that.

**Performance.**
- The 3D scene is procedural, so there are no model or texture downloads, and therefore no GLB or Draco step.
- It loads only after the browser goes idle (`requestIdleCallback`), behind a pure-CSS fallback.
- It stops rendering when off-screen or when the tab is hidden.
- It adapts pixel ratio with `PerformanceMonitor`, caps DPR at 1.5 (1.25 on mobile), and cuts particle counts on mobile and at the "low" intensity setting.
- Devices without WebGL, or reporting under 2 GB RAM, keep the CSS fallback.
- The ambient background is a 30 fps 2D canvas, not a second WebGL context.
- `prefers-reduced-motion` disables smooth scrolling and reveals and renders a single still frame.

**Animation ownership** (no two systems animate the same element):
- GSAP: the hero entrance timeline, with ScrollTrigger kept in sync with smooth scrolling.
- An IntersectionObserver plus CSS transitions: section reveals.
- Lenis: scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync.
- CSS: hover and tilt micro-interactions.

## Dependency choices

| Package | Why | Licence |
| --- | --- | --- |
| `three`, `@react-three/fiber`, `@react-three/drei` | 3D hero; Drei's `Environment`/`Lightformer` give metallic reflections without downloading an HDR | MIT |
| `gsap`, `@gsap/react` | Timeline + ScrollTrigger (GSAP is free for all use, including commercial) | GSAP Standard "no charge" licence |
| `lenis` | Smooth scrolling | MIT |
| `@supabase/supabase-js`, `@supabase/ssr` | Database, auth, storage; cookie sessions for the App Router | MIT |
| `zod` | Shared client/server validation | MIT |
| `lucide-react` | UI icons | ISC |
| `simple-icons` | Technology logos (curated subset, tree-shaken) | CC0-1.0 |

Deliberately **not** added:
- **Motion/Framer Motion:** GSAP plus CSS already cover every transition, and a second animation runtime would be redundant.
- **shadcn/ui, Aceternity, Magic UI, React Bits:** the components are original, which keeps the design distinctive and the bundle small.
- **@react-three/postprocessing:** bloom passes are expensive on low-power GPUs; the glow comes from additive sprites and emissive materials instead.
- **The Resend SDK:** a single REST call does the job.
