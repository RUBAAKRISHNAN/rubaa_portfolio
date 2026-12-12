# Setup guide

This connects the portfolio to Supabase (database, auth, storage) and Resend (contact email). Both have free tiers that comfortably cover a personal portfolio.

---

## 1. Create the Supabase project

1. Sign in at <https://supabase.com> → **New project**. Choose a strong database password and the region closest to your visitors (e.g. *South Asia (Mumbai)*).
2. When it's ready, open **Project Settings → API** and note:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role / secret key** → `SUPABASE_SERVICE_ROLE_KEY` (server only — never share it or prefix it with `NEXT_PUBLIC_`)

## 2. Create the schema

**Option A — SQL editor (simplest)**

1. Open **SQL Editor → New query**.
2. Paste the full contents of `supabase/migrations/20261212000000_init.sql` → **Run**.
3. New query → paste `supabase/seed.sql` → **Run**.

**Option B — Supabase CLI**

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push                      # applies supabase/migrations
psql "<connection string>" -f supabase/seed.sql
```

The migration creates:
- all tables, constraints, indexes and `updated_at` triggers
- Row Level Security policies
- the `is_admin()` and `publish_resume()` functions
- two storage buckets: `media` (public; images only, ≤ 5 MB) and `resumes` (private; PDF only, ≤ 10 MB)

## 3. Lock down authentication

There is **no public admin registration**. Do both of these:

1. **Authentication → Sign In / Providers → Email**: keep the provider enabled.
2. **Authentication → Sign In / Providers**: turn **off** “Allow new users to sign up”.

Even if someone did manage to create an account, they could not read or change anything: only users listed in `public.admins` are authorized, by the database itself.

## 4. Create your admin account

1. **Authentication → Users → Add user → Create new user**. Enter your email and a strong password, and tick **Auto Confirm User**.
2. **SQL Editor** → run, using your email:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'gtkrish1906@gmail.com';
   ```

3. Sign in at `/admin/login`.

To remove an admin later: `delete from public.admins where user_id = '<uuid>';`
To change your password: **Authentication → Users → … → Send password recovery**, or set a new one from the same menu.

## 5. Contact form email (Resend)

1. Sign up at <https://resend.com> → **API Keys → Create API key** → `RESEND_API_KEY`.
2. Set `CONTACT_TO_EMAIL` to the inbox that should receive messages.
3. `CONTACT_FROM_EMAIL`:
   - **Without a domain:** use `Portfolio <onboarding@resend.dev>`. Resend's test sender can **only deliver to the email address you signed up to Resend with**, so sign up with the same address as `CONTACT_TO_EMAIL`.
   - **With a domain:** add it under **Domains**, create the DNS records Resend shows, wait for "Verified", then use e.g. `Portfolio <hello@yourdomain.com>`.
4. Set `CONTACT_IP_SALT` to any long random string (it's used to hash visitor IPs for rate limiting). For example:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

What visitors see in each configuration:

| Configured | Visitor sees |
| --- | --- |
| Resend + service role | “delivered” (only after Resend confirms); the message is also saved in the dashboard |
| Service role only | “saved, email notification couldn't be delivered” |
| Resend only | “delivered” (not saved to the dashboard) |
| Neither | “contact form isn't configured — please email directly” |

## 6. Run locally

```bash
cp .env.example .env.local    # paste the values from steps 1 and 5
npm install
npm run dev
```

Open <http://localhost:3000> for the site and <http://localhost:3000/admin> for the dashboard.

`npm run dev` compiles each page on first visit and ships unminified code, so it feels slow (several seconds, ~11 MB on the home page). To see real speed, run `npm run preview`, which builds and serves the production version (well under a second, ~0.4 MB before the 3D scene loads).

## 7. First things to do in the dashboard

- **Profile:** upload a photo; add LinkedIn and a phone number if you want them shown (empty fields stay hidden).
- **Resume:** upload your PDF with “Publish immediately” on. The **Download Resume** button appears automatically.
- **Projects:** for each project, add GitHub and live links, a thumbnail, screenshots, and the case-study sections (problem, solution, features, architecture, challenges). Sections without content are not shown.
- **Education:** add your start and end years.
- **Experience / Certifications:** add internships, achievements and certificates. They appear in the About section once added.
- **Website settings:** set the meta description, accent colours and animation intensity.

## 8. Verify the security rules (optional)

The RLS suite runs the real migration against a throwaway local PostgreSQL and checks 40+ assertions:
- anonymous visitors cannot see drafts, hidden rows or messages;
- signed-in non-admins cannot write anything or promote themselves;
- admins can do everything;
- only the published resume is downloadable.

```bash
npm run test:rls          # needs PostgreSQL 15+ installed locally; set PG_BIN if not auto-detected
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `/admin` says “Connect Supabase” | Env vars missing or still the placeholder values; restart `npm run dev` after editing `.env.local`. |
| “This account is not authorized” | Step 4.2 not run for that email, or a typo in the email. |
| Image upload fails with “new row violates row-level security” | You are not in `public.admins`, or your session expired — sign out and in again. |
| Uploaded images don't display | Check that `NEXT_PUBLIC_SUPABASE_URL` matches the project that has the `media` bucket. |
| Contact form says “saved, but email…” | Check `RESEND_API_KEY`, and that the sender is allowed to send to `CONTACT_TO_EMAIL` (see 5.3). The dashboard's **Messages** page shows each message's email status. |
| Changes don't appear on the site | They appear on the next request after saving; hard-refresh the page. Changes made directly in the Supabase table editor appear within 5 minutes (the ISR window). |
