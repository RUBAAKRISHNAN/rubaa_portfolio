-- =============================================================================
-- Initial portfolio content. Safe to run once on a fresh database.
-- Only facts supplied by the owner are included; unknown fields stay empty.
-- Everything here is editable from /admin.
-- =============================================================================

insert into public.profiles (id, full_name, title, tagline, about, interests, philosophy, email, location, github_url, avatar_path)
values (
  1,
  'Rubaakrishnan K',
  'Full Stack Developer',
  'Building Digital Experiences Through Code and Creativity.',
  'I''m a Full Stack Developer passionate about building scalable web applications, interactive digital experiences, and practical software solutions. I enjoy working across frontend and backend technologies and transforming ideas into functional products.',
  array['Scalable web applications', 'Interactive digital experiences', 'Practical software solutions', 'Frontend & backend engineering'],
  'Start from the problem, keep the architecture simple, and ship something that genuinely works — then refine it.',
  'gtkrish1906@gmail.com',
  'Tamil Nadu, India',
  'https://github.com/RUBAAKRISHNAN',
  '/profile/rubaakrishnan.jpg'
)
on conflict (id) do nothing;

insert into public.site_settings (id, site_title, meta_description, hero_title, hero_subtitle, accent_primary, accent_secondary, accent_highlight)
values (
  1,
  'Rubaakrishnan K — Full Stack Developer',
  'Portfolio of Rubaakrishnan K, a Full Stack Developer from Tamil Nadu, India, building scalable web applications with React, Node.js, Express and SQL/NoSQL databases.',
  'Full Stack Developer',
  'Building Digital Experiences Through Code and Creativity.',
  '#ff7a3d', '#ff3d7f', '#ffc94d'
)
on conflict (id) do nothing;

insert into public.skills (name, category, icon, sort_order) values
  ('HTML',         'frontend',    'html5',      10),
  ('CSS',          'frontend',    'css',        20),
  ('JavaScript',   'frontend',    'javascript', 30),
  ('React',        'frontend',    'react',      40),
  ('Node.js',      'backend',     'nodedotjs',  10),
  ('Express.js',   'backend',     'express',    20),
  ('REST APIs',    'backend',     'openapiinitiative', 30),
  ('PostgreSQL',   'database',    'postgresql', 10),
  ('MySQL',        'database',    'mysql',      20),
  ('MongoDB',      'database',    'mongodb',    30),
  ('SQL',          'database',    'sql',        40),
  ('JavaScript',   'programming', 'javascript', 10),
  ('Java (fundamentals)', 'programming', 'java', 20),
  ('Git',          'tools',       'git',        10),
  ('GitHub',       'tools',       'github',     20),
  ('VS Code',      'tools',       'vscode',     30)
on conflict (category, name) do nothing;

insert into public.education (institution, degree, field, location, grade, sort_order)
values (
  'Velalar College of Engineering and Technology',
  'B.E.',
  'Electronics and Communication Engineering',
  'Erode, Tamil Nadu',
  'CGPA 8.14',
  10
);

-- Projects. Details come from each project's own public README / npm entry;
-- links and screenshots were checked against the public GitHub profile.
-- Images under /projects/... are bundled with the site (public/projects).
insert into public.projects (slug, title, summary, description, category, tech_stack, features, thumbnail_path, github_url, live_url, status, is_featured, sort_order) values
  ('shieldlint', 'ShieldLint',
   'A security linter for Express.js: a VS Code extension that underlines risky code as you type, and a website that grades a file from A to F.',
   'Both the extension and the website use the same scanner. It parses code with Babel, works out the routes, middleware order and which variables hold request data (taint tracking), then runs 15 rules over it. The extension works offline and never uploads your code; the website scans through an Express API that is protected by websec-kit. It reads one file at a time, so no findings doesn''t mean the code is safe.',
   'Developer Tool', array['TypeScript', 'Babel', 'VS Code API', 'React', 'Vite', 'Express', 'Zod', 'Prisma', 'PostgreSQL', 'Vitest'],
   array['15 rules, including SQL and NoSQL injection, hard-coded secrets, insecure CORS and login routes without a rate limit', 'Squiggles while you type, with a hover that explains what is wrong and why it is dangerous', 'One-click Quick Fixes, plus Fix All for the fixes that are safe to apply together', 'Website: paste or upload a file, get a grade, apply fixes and share the report with a link', 'Published on the VS Code Marketplace', 'GitHub Actions runs the tests on every push, including extension tests in a real VS Code'],
   '/projects/shieldlint/web-scan.png', 'https://github.com/RUBAAKRISHNAN/shieldlint', 'https://getshieldlint.vercel.app',
   'published', true, 5),
  ('websec-kit', 'WebSec Kit',
   'Strong-default security middleware for Express: one call adds security headers, CORS, rate limiting, CSRF and input checks, in the right order.',
   'An open-source npm package that combines well-known security packages (helmet, cors, express-rate-limit, csrf-csrf, argon2, jose, zod, pino) behind a single websec() call with safe defaults. It fails closed: in production it refuses to start without strong secrets. Published as four packages from one monorepo; still in early 0.x development, so the API may change before 1.0.',
   'Open Source', array['TypeScript', 'Node.js', 'Express', 'Zod', 'Vitest'],
   array['One app.use(websec()) call adds security headers, CORS, rate limiting, body limits, input checks and CSRF protection', 'Fails closed: refuses to start in production without strong session, CSRF and JWT secrets', 'Optional browser helpers (@websec-kit/frontend): sanitizeHtml, secureFetch and safe links', 'A CLI (@websec-kit/cli) with websec init and websec audit', 'Built only from well-known packages, with no home-made cryptography'],
   null, 'https://github.com/RUBAAKRISHNAN/websec-kit', 'https://www.npmjs.com/package/websec-kit',
   'published', true, 10),
  ('student-management-system', 'EduTrack — Student Management System',
   'A full-stack student management system with role-based login, automatic SGPA/CGPA from marks, and PDF and Excel reports.',
   'Admins, teachers and students each get their own view: admins manage everything, teachers enter marks and download reports, and students see only their own profile and results. Marks are graded automatically and SGPA/CGPA are calculated from them. It works on desktop and phones.',
   'Full Stack', array['React', 'Node.js', 'Express', 'MySQL', 'JWT'],
   array['Role-based login for admin, teacher and student', 'Student self sign-up, checked against the roll number, college email and date of birth on record', 'Dashboard with KPI cards, charts, top performers and low-attendance alerts', 'Automatic grades, SGPA and CGPA from internal (40) and external (60) marks', 'PDF report cards, plus Excel (.xlsx) import and export with row-by-row error reporting', 'Responsive layout with light and dark mode: tables on desktop, cards and bottom sheets on phones'],
   '/projects/edutrack/sign-in.png', 'https://github.com/RUBAAKRISHNAN/student-dashboard-management', 'https://student-dashboard-management-seven.vercel.app',
   'published', true, 20),
  ('ram-guardian', 'RAM Guardian',
   'A Chrome extension that frees memory from idle tabs (8 heavy tabs went from 1235 MB to 462 MB, −63%) and shares tabs across devices.',
   'It unloads idle tabs sooner as system memory fills up, never closes anything, and lets you keep any tab awake. Tabs can be sent between Chrome profiles and computers with a one-time code or QR code, backed by a Node.js / Express API with PostgreSQL.',
   'Browser Extension', array['TypeScript', 'React', 'Chrome APIs', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'Drizzle ORM', 'PostgreSQL'],
   array['Measured saving: 8 heavy tabs went from 1235 MB to 462 MB of private memory (−63%), read from Windows process counters', 'Adapts to memory pressure, from Normal up to Emergency mode', 'Per-tab Keep awake; protected sites, pinned tabs and tabs playing audio are never touched', 'Cross-device tab sharing with single-use, expiring, rate-limited codes stored as peppered hashes, plus a QR handoff', 'Workspaces, a duplicate finder, analytics and a side panel', '121 unit tests, Playwright end-to-end tests and 22 scripted release scenarios in real Chrome'],
   '/projects/ram-guardian/dashboard.png', 'https://github.com/RUBAAKRISHNAN/ram-guardian', '',
   'published', true, 30),
  ('brain-mri-classification', 'Brain MRI Classification Research',
   'Medical image classification research using ResNet-18 and Grad-CAM.',
   '',
   'Research', array['Python', 'PyTorch', 'ResNet-18', 'Grad-CAM'],
   '{}'::text[],
   null, '', '',
   'published', false, 40)
on conflict (slug) do nothing;

insert into public.project_images (project_id, storage_path, alt, sort_order)
select id, v.storage_path, v.alt, v.sort_order
from public.projects, (values
  ('/projects/ram-guardian/tab-manager.png', 'RAM Guardian Tab Manager listing unloaded and kept-awake tabs', 10),
  ('/projects/ram-guardian/welcome.png', 'RAM Guardian first-run welcome screen', 20),
  ('/projects/ram-guardian/settings.png', 'RAM Guardian settings page', 30)
) as v(storage_path, alt, sort_order)
where slug = 'ram-guardian'
  and not exists (select 1 from public.project_images pi where pi.project_id = projects.id);

insert into public.project_images (project_id, storage_path, alt, sort_order)
select id, v.storage_path, v.alt, v.sort_order
from public.projects, (values
  ('/projects/shieldlint/vscode-hover.png', 'ShieldLint in VS Code explaining an SQL injection on hover', 10),
  ('/projects/shieldlint/vscode-quick-fix.png', 'ShieldLint Quick Fix menu in VS Code adding missing cookie flags', 20)
) as v(storage_path, alt, sort_order)
where slug = 'shieldlint'
  and not exists (select 1 from public.project_images pi where pi.project_id = projects.id);

-- GitHub / LinkedIn live on the profile row; social_links holds any additional
-- profiles (LeetCode, X, Dev.to …) and starts empty.
