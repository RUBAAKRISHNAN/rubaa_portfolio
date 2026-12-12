-- =============================================================================
-- Portfolio schema — initial migration
-- Tables, constraints, indexes, Row Level Security and Storage policies.
--
-- Security model
--   * anon / authenticated users may READ published / visible content only.
--   * Only users listed in public.admins may write anything.
--   * contact_messages are inserted by the server (service role) only, and are
--     readable / editable by admins only.
--   * There is no self-service admin registration: an admin row can only be
--     created with SQL (service role / dashboard SQL editor).
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Admins (authorization list — not exposed for writes through the API)
-- -----------------------------------------------------------------------------

create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- An authenticated user may see only their own admin row (used for diagnostics).
create policy "admins: read own row"
  on public.admins for select
  to authenticated
  using (user_id = auth.uid());

-- SECURITY DEFINER so policies can consult the admins table without exposing it.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Profile (singleton row, id = 1)
-- -----------------------------------------------------------------------------

create table public.profiles (
  id                  smallint primary key default 1 check (id = 1),
  full_name           text not null check (char_length(full_name) between 1 and 120),
  title               text not null check (char_length(title) between 1 and 120),
  tagline             text not null default '' check (char_length(tagline) <= 200),
  about               text not null default '' check (char_length(about) <= 4000),
  interests           text[] not null default '{}',
  philosophy          text not null default '' check (char_length(philosophy) <= 2000),
  avatar_path         text,
  email               text not null default '' check (email = '' or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone               text not null default '' check (char_length(phone) <= 40),
  location            text not null default '' check (char_length(location) <= 120),
  github_url          text not null default '' check (github_url = '' or github_url ~* '^https?://'),
  linkedin_url        text not null default '' check (linkedin_url = '' or linkedin_url ~* '^https?://'),
  open_to_work        boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Projects + images
-- -----------------------------------------------------------------------------

create table public.projects (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title           text not null check (char_length(title) between 1 and 120),
  summary         text not null default '' check (char_length(summary) <= 400),
  description     text not null default '' check (char_length(description) <= 6000),
  category        text not null default 'Web App' check (char_length(category) between 1 and 60),
  tech_stack      text[] not null default '{}',
  problem         text not null default '' check (char_length(problem) <= 4000),
  solution        text not null default '' check (char_length(solution) <= 4000),
  features        text[] not null default '{}',
  architecture    text not null default '' check (char_length(architecture) <= 4000),
  challenges      text not null default '' check (char_length(challenges) <= 4000),
  thumbnail_path  text,
  github_url      text not null default '' check (github_url = '' or github_url ~* '^https?://'),
  live_url        text not null default '' check (live_url = '' or live_url ~* '^https?://'),
  period          text not null default '' check (char_length(period) <= 60),
  status          text not null default 'draft' check (status in ('draft', 'published')),
  is_featured     boolean not null default false,
  show_in_journey boolean not null default false,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index projects_public_idx on public.projects (status, sort_order);
create index projects_featured_idx on public.projects (is_featured) where status = 'published';

create table public.project_images (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects (id) on delete cascade,
  storage_path text not null check (char_length(storage_path) <= 500),
  alt          text not null default '' check (char_length(alt) <= 200),
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create index project_images_project_idx on public.project_images (project_id, sort_order);

-- -----------------------------------------------------------------------------
-- Skills
-- -----------------------------------------------------------------------------

create table public.skills (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 60),
  category    text not null check (category in ('frontend', 'backend', 'database', 'programming', 'tools', 'other')),
  icon        text not null default '' check (char_length(icon) <= 60),
  is_visible  boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (category, name)
);

create index skills_category_idx on public.skills (category, sort_order);

-- -----------------------------------------------------------------------------
-- Education / Experience / Certifications
-- -----------------------------------------------------------------------------

create table public.education (
  id           uuid primary key default gen_random_uuid(),
  institution  text not null check (char_length(institution) between 1 and 160),
  degree       text not null check (char_length(degree) between 1 and 160),
  field        text not null default '' check (char_length(field) <= 160),
  location     text not null default '' check (char_length(location) <= 120),
  start_label  text not null default '' check (char_length(start_label) <= 40),
  end_label    text not null default '' check (char_length(end_label) <= 40),
  grade        text not null default '' check (char_length(grade) <= 60),
  description  text not null default '' check (char_length(description) <= 2000),
  is_visible   boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.experience (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null default 'internship'
                check (kind in ('internship', 'job', 'freelance', 'achievement', 'volunteer', 'other')),
  title         text not null check (char_length(title) between 1 and 160),
  organization  text not null default '' check (char_length(organization) <= 160),
  location      text not null default '' check (char_length(location) <= 120),
  start_label   text not null default '' check (char_length(start_label) <= 40),
  end_label     text not null default '' check (char_length(end_label) <= 40),
  description   text not null default '' check (char_length(description) <= 3000),
  highlights    text[] not null default '{}',
  url           text not null default '' check (url = '' or url ~* '^https?://'),
  is_visible    boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.certifications (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 1 and 160),
  issuer          text not null default '' check (char_length(issuer) <= 160),
  issued_label    text not null default '' check (char_length(issued_label) <= 40),
  credential_id   text not null default '' check (char_length(credential_id) <= 120),
  credential_url  text not null default '' check (credential_url = '' or credential_url ~* '^https?://'),
  description     text not null default '' check (char_length(description) <= 2000),
  is_visible      boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Social links
-- -----------------------------------------------------------------------------

create table public.social_links (
  id          uuid primary key default gen_random_uuid(),
  platform    text not null check (char_length(platform) between 1 and 40),
  label       text not null default '' check (char_length(label) <= 60),
  url         text not null check (url ~* '^(https?://|mailto:)'),
  is_visible  boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Site settings (singleton row, id = 1)
-- -----------------------------------------------------------------------------

create table public.site_settings (
  id                    smallint primary key default 1 check (id = 1),
  site_title            text not null default 'Portfolio' check (char_length(site_title) between 1 and 120),
  meta_description      text not null default '' check (char_length(meta_description) <= 300),
  hero_title            text not null default '' check (char_length(hero_title) <= 160),
  hero_subtitle         text not null default '' check (char_length(hero_subtitle) <= 300),
  accent_primary        text not null default '#ff7a3d' check (accent_primary ~* '^#[0-9a-f]{6}$'),
  accent_secondary      text not null default '#ff3d7f' check (accent_secondary ~* '^#[0-9a-f]{6}$'),
  accent_highlight      text not null default '#ffc94d' check (accent_highlight ~* '^#[0-9a-f]{6}$'),
  background_animation  boolean not null default true,
  animation_intensity   text not null default 'medium' check (animation_intensity in ('low', 'medium', 'high')),
  show_projects         boolean not null default true,
  show_journey          boolean not null default true,
  show_resume_button    boolean not null default true,
  show_social_links     boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Resume metadata (files live in the private "resumes" bucket)
-- -----------------------------------------------------------------------------

create table public.resume_metadata (
  id            uuid primary key default gen_random_uuid(),
  file_name     text not null check (char_length(file_name) between 1 and 200),
  storage_path  text not null unique check (storage_path ~ '^[A-Za-z0-9/_.-]+\.pdf$'),
  size_bytes    integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  mime_type     text not null default 'application/pdf' check (mime_type = 'application/pdf'),
  is_published  boolean not null default false,
  uploaded_at   timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- At most one published resume at any time.
create unique index resume_one_published_idx on public.resume_metadata (is_published) where is_published;

-- Atomically publish a resume (unpublish all others in the same transaction).
create or replace function public.publish_resume(resume_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  update public.resume_metadata set is_published = false where is_published and id <> resume_id;
  update public.resume_metadata set is_published = true where id = resume_id;
  if not found then
    raise exception 'resume not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.publish_resume(uuid) from public, anon;
grant execute on function public.publish_resume(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Contact messages
-- -----------------------------------------------------------------------------

create table public.contact_messages (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 100),
  email         text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  subject       text not null check (char_length(subject) between 1 and 150),
  message       text not null check (char_length(message) between 10 and 5000),
  ip_hash       text not null default '' check (char_length(ip_hash) <= 128),
  user_agent    text not null default '' check (char_length(user_agent) <= 400),
  status        text not null default 'new' check (status in ('new', 'read', 'archived')),
  email_status  text not null default 'pending' check (email_status in ('pending', 'sent', 'failed', 'not_configured')),
  created_at    timestamptz not null default now()
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);
create index contact_messages_ip_idx on public.contact_messages (ip_hash, created_at desc);

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'projects', 'skills', 'education', 'experience',
    'certifications', 'social_links', 'site_settings', 'resume_metadata'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t
    );
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.profiles          enable row level security;
alter table public.projects          enable row level security;
alter table public.project_images    enable row level security;
alter table public.skills            enable row level security;
alter table public.education         enable row level security;
alter table public.experience        enable row level security;
alter table public.certifications    enable row level security;
alter table public.social_links      enable row level security;
alter table public.site_settings     enable row level security;
alter table public.resume_metadata   enable row level security;
alter table public.contact_messages  enable row level security;

-- Singletons: anyone may read; admins may update / insert.
create policy "profiles: public read"   on public.profiles      for select to anon, authenticated using (true);
create policy "profiles: admin write"   on public.profiles      for all    to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "settings: public read"   on public.site_settings for select to anon, authenticated using (true);
create policy "settings: admin write"   on public.site_settings for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- Projects: published rows are public; admins see and change everything.
create policy "projects: public read published" on public.projects
  for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy "projects: admin insert" on public.projects for insert to authenticated with check (public.is_admin());
create policy "projects: admin update" on public.projects for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "projects: admin delete" on public.projects for delete to authenticated using (public.is_admin());

-- Project images follow their project's visibility.
create policy "project_images: public read published" on public.project_images
  for select to anon, authenticated using (
    public.is_admin() or exists (
      select 1 from public.projects p where p.id = project_id and p.status = 'published'
    )
  );
create policy "project_images: admin insert" on public.project_images for insert to authenticated with check (public.is_admin());
create policy "project_images: admin update" on public.project_images for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "project_images: admin delete" on public.project_images for delete to authenticated using (public.is_admin());

-- Visible-flag tables.
do $$
declare t text;
begin
  foreach t in array array['skills', 'education', 'experience', 'certifications', 'social_links'] loop
    execute format(
      'create policy %I on public.%I for select to anon, authenticated using (is_visible or public.is_admin())',
      t || ': public read visible', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (public.is_admin())',
      t || ': admin insert', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      t || ': admin update', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (public.is_admin())',
      t || ': admin delete', t);
  end loop;
end;
$$;

-- Resume metadata: only the published resume is public.
create policy "resume: public read published" on public.resume_metadata
  for select to anon, authenticated using (is_published or public.is_admin());
create policy "resume: admin insert" on public.resume_metadata for insert to authenticated with check (public.is_admin());
create policy "resume: admin update" on public.resume_metadata for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "resume: admin delete" on public.resume_metadata for delete to authenticated using (public.is_admin());

-- Contact messages: no public access at all (server inserts with service role).
create policy "messages: admin read"   on public.contact_messages for select to authenticated using (public.is_admin());
create policy "messages: admin update" on public.contact_messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "messages: admin delete" on public.contact_messages for delete to authenticated using (public.is_admin());

-- Table privileges (RLS still applies on top of these).
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.projects, public.project_images, public.skills,
  public.education, public.experience, public.certifications, public.social_links,
  public.site_settings, public.resume_metadata
  to anon, authenticated;
grant insert, update, delete on public.profiles, public.projects, public.project_images, public.skills,
  public.education, public.experience, public.certifications, public.social_links,
  public.site_settings, public.resume_metadata
  to authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant select on public.admins to authenticated;

-- -----------------------------------------------------------------------------
-- Storage buckets & policies
--   media   : public bucket for profile photo and project images (images only)
--   resumes : PRIVATE bucket; only the published resume's object is readable
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media',   'media',   true,  5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('resumes', 'resumes', false, 10485760, array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "media: public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');
create policy "media: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "media: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
create policy "media: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());

create policy "resumes: read published or admin" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'resumes' and (
      public.is_admin() or exists (
        select 1 from public.resume_metadata r where r.storage_path = name and r.is_published
      )
    )
  );
create policy "resumes: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'resumes' and public.is_admin());
create policy "resumes: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'resumes' and public.is_admin()) with check (bucket_id = 'resumes' and public.is_admin());
create policy "resumes: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'resumes' and public.is_admin());
