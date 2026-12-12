# Deployment guide

**Target:** Vercel (hosting) + Supabase (data) + GitHub (source). All three have free tiers suitable for this site.

Complete [SETUP.md](SETUP.md) steps 1–5 first.

---

## 1. Push the code to GitHub

```bash
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/RUBAAKRISHNAN/portfolio.git   # create the empty repo on GitHub first
git push -u origin main
```

`.gitignore` already excludes `.env*` files (except `.env.example`), `node_modules` and build output. Before your first push, check that no secrets are staged: `git status` should not list `.env.local`.

## 2. Import into Vercel

1. <https://vercel.com/new> → **Import** the GitHub repository. The framework preset is detected as **Next.js**, and the defaults are correct (build `next build`, Node 20+).
2. Under **Environment Variables**, add the following for **Production** and **Preview**:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-project>.vercel.app` (or your custom domain later) |
| `NEXT_PUBLIC_SUPABASE_URL` | from Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role / secret key (**do not** expose to the client) |
| `RESEND_API_KEY` | from Resend |
| `CONTACT_TO_EMAIL` | your inbox |
| `CONTACT_FROM_EMAIL` | `Portfolio <onboarding@resend.dev>` or your verified sender |
| `CONTACT_IP_SALT` | long random string |

3. Click **Deploy**.

> `NEXT_PUBLIC_*` values are baked in at build time. If you change one, **redeploy** (Deployments → … → Redeploy).

## 3. Point Supabase Auth at the live site

In Supabase → **Authentication → URL Configuration**:
- **Site URL:** `https://<your-domain>`
- **Redirect URLs:** add `https://<your-domain>/**` (and `http://localhost:3000/**` for local development)

## 4. Post-deploy checklist

Run through these on the live URL. Don't treat the deployment as done until they pass.

- [ ] Home page loads; the 3D hero appears after a moment; no errors in the browser console.
- [ ] `/projects/ram-guardian` loads, with its screenshots.
- [ ] `/admin` redirects to `/admin/login`; signing in with your admin account works.
- [ ] Edit something on the Profile page → save → the home page shows it after a refresh.
- [ ] Upload a resume with “Publish immediately” → **Download Resume** appears and downloads that file.
- [ ] Send a test message from the contact form → it arrives in your inbox and appears under **Messages**.
- [ ] `/robots.txt` and `/sitemap.xml` use your real domain.
- [ ] Optional: run the automated smoke test against production:

  ```bash
  BASE_URL=https://<your-domain> npm run test:e2e
  ```

  (It submits one test message through the contact form.)

## 5. Custom domain

1. Vercel → Project → **Settings → Domains → Add**, e.g. `rubaakrishnan.dev`.
2. At your domain registrar, add the DNS records Vercel shows:
   - apex domain: an `A` record to the IP Vercel gives you;
   - `www`: a `CNAME` to `cname.vercel-dns.com`, or follow Vercel's exact values.
3. Wait for Vercel to show **Valid Configuration**. HTTPS certificates are issued automatically.
4. Update the domain everywhere it's used:
   - `NEXT_PUBLIC_SITE_URL` in Vercel → then **redeploy**
   - Supabase → Authentication → URL Configuration (step 3)
   - Optional: verify the domain in Resend and switch `CONTACT_FROM_EMAIL` to `hello@yourdomain`, so mail comes from your own domain and can be delivered to any address.

## 6. Updating the site

- **Content:** use `/admin`. No redeploy needed.
- **Code:** push to `main` and Vercel deploys automatically. Every pull request gets its own preview URL.
- **Database changes:** add a new file under `supabase/migrations/` and apply it the same way as the first (SQL editor or `npx supabase db push`). Never edit a migration that has already been applied.

## Free-tier notes

- Supabase pauses free projects after about a week with no activity. Visiting the site or the dashboard counts as activity; you can resume a paused project from the Supabase dashboard. While a project is paused, the site keeps serving its last successfully generated pages (failed regenerations never overwrite them), but the dashboard and contact-form storage are unavailable.
- Vercel Hobby is for personal, non-commercial projects, which suits a portfolio.
- Resend's free tier allows 100 emails a day, which is plenty for a contact form.

## Production build locally

```bash
npm run check          # lint + typecheck + unit tests + production build
npm start              # serve the build on http://localhost:3000
```
