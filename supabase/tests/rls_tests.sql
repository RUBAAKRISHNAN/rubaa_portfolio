-- =============================================================================
-- Row Level Security tests. Run by scripts/test-rls.mjs against a throwaway
-- PostgreSQL cluster with migrations + seed applied. Any failed assertion
-- raises an exception and aborts with a non-zero exit code.
-- =============================================================================
\set ON_ERROR_STOP on
\set QUIET on

-- Fixture users ---------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a0a0', 'admin@example.test'),
  ('00000000-0000-0000-0000-00000000b0b0', 'random@example.test');
insert into public.admins (user_id) values ('00000000-0000-0000-0000-00000000a0a0');

-- Fixtures that only the superuser can create
insert into public.projects (slug, title, status) values ('secret-draft', 'Secret Draft', 'draft');
insert into public.project_images (project_id, storage_path)
  select id, 'projects/secret.png' from public.projects where slug = 'secret-draft';
insert into public.skills (name, category, is_visible) values ('Hidden Skill', 'tools', false);
insert into public.contact_messages (name, email, subject, message) values
  ('Visitor', 'visitor@example.test', 'Hello', 'This is a test message body.');
insert into public.resume_metadata (id, file_name, storage_path, size_bytes, is_published) values
  ('11111111-1111-1111-1111-111111111111', 'old.pdf', 'resume/old.pdf', 1000, true),
  ('22222222-2222-2222-2222-222222222222', 'new.pdf', 'resume/new.pdf', 2000, false);
insert into storage.objects (bucket_id, name) values
  ('resumes', 'resume/old.pdf'), ('resumes', 'resume/new.pdf'), ('media', 'avatar/me.png');

create schema if not exists tests;
create or replace function tests.assert(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'ASSERTION FAILED: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;
grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

-- =============================================================================
-- 1. Anonymous visitor
-- =============================================================================
set role anon;
select set_config('request.jwt.claims', '', false);

select tests.assert((select count(*) from public.profiles) = 1, 'anon can read profile');
select tests.assert((select count(*) from public.site_settings) = 1, 'anon can read site settings');
select tests.assert((select count(*) from public.projects) = 6, 'anon sees only the 6 published projects');
select tests.assert(not exists (select 1 from public.projects where slug = 'secret-draft'), 'anon cannot see draft project');
select tests.assert((select count(*) from public.project_images) = 0, 'anon cannot see images of draft project');
select tests.assert(not exists (select 1 from public.skills where name = 'Hidden Skill'), 'anon cannot see hidden skill');
select tests.assert((select count(*) from public.resume_metadata) = 1, 'anon sees only the published resume');
select tests.assert(
  (select count(*) from storage.objects where bucket_id = 'resumes') = 1
  and exists (select 1 from storage.objects where name = 'resume/old.pdf'),
  'anon can read only the published resume file');
select tests.assert(exists (select 1 from storage.objects where bucket_id = 'media'), 'anon can read public media');

do $$ begin
  begin
    perform 1 from public.contact_messages;
    raise exception 'ASSERTION FAILED: anon read contact_messages';
  exception when insufficient_privilege then raise notice 'ok - anon cannot read contact messages';
  end;
  begin
    insert into public.contact_messages (name, email, subject, message) values ('x', 'x@x.io', 'x', 'spam spam spam');
    raise exception 'ASSERTION FAILED: anon inserted contact message';
  exception when insufficient_privilege then raise notice 'ok - anon cannot insert contact messages directly';
  end;
  begin
    insert into public.projects (slug, title) values ('hack', 'Hack');
    raise exception 'ASSERTION FAILED: anon inserted project';
  exception when insufficient_privilege then raise notice 'ok - anon cannot insert projects';
  end;
  begin
    update public.profiles set full_name = 'Hacked';
    raise exception 'ASSERTION FAILED: anon updated profile';
  exception when insufficient_privilege then raise notice 'ok - anon cannot update profile';
  end;
  begin
    insert into storage.objects (bucket_id, name) values ('media', 'evil.png');
    raise exception 'ASSERTION FAILED: anon uploaded media';
  exception when insufficient_privilege then raise notice 'ok - anon cannot upload media';
  end;
  begin
    perform public.publish_resume('22222222-2222-2222-2222-222222222222');
    raise exception 'ASSERTION FAILED: anon published resume';
  exception when insufficient_privilege then raise notice 'ok - anon cannot publish resume';
  end;
end $$;

reset role;

-- =============================================================================
-- 2. Signed-in user who is NOT an admin (e.g. someone who signed up anyway)
-- =============================================================================
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000b0b0","role":"authenticated"}', false);

select tests.assert(not public.is_admin(), 'non-admin: is_admin() is false');
select tests.assert((select count(*) from public.projects) = 6, 'non-admin sees only published projects');
select tests.assert((select count(*) from public.contact_messages) = 0, 'non-admin cannot read contact messages');
select tests.assert((select count(*) from public.admins) = 0, 'non-admin cannot list admins');

with u as (update public.profiles set full_name = 'Hacked' returning 1)
select tests.assert((select count(*) from u) = 0, 'non-admin update of profile affects 0 rows');
with d as (delete from public.projects returning 1)
select tests.assert((select count(*) from d) = 0, 'non-admin delete of projects affects 0 rows');

do $$ begin
  begin
    insert into public.projects (slug, title) values ('hack', 'Hack');
    raise exception 'ASSERTION FAILED: non-admin inserted project';
  exception when insufficient_privilege then raise notice 'ok - non-admin cannot insert projects';
  end;
  begin
    insert into public.admins (user_id) values ('00000000-0000-0000-0000-00000000b0b0');
    raise exception 'ASSERTION FAILED: non-admin promoted self';
  exception when insufficient_privilege then raise notice 'ok - non-admin cannot add themselves to admins';
  end;
  begin
    insert into storage.objects (bucket_id, name) values ('resumes', 'resume/evil.pdf');
    raise exception 'ASSERTION FAILED: non-admin uploaded resume';
  exception when insufficient_privilege then raise notice 'ok - non-admin cannot upload resumes';
  end;
  begin
    perform public.publish_resume('22222222-2222-2222-2222-222222222222');
    raise exception 'ASSERTION FAILED: non-admin published resume';
  exception when insufficient_privilege then raise notice 'ok - non-admin cannot publish resume';
  end;
end $$;

reset role;

-- =============================================================================
-- 3. Administrator
-- =============================================================================
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a0a0","role":"authenticated"}', false);

select tests.assert(public.is_admin(), 'admin: is_admin() is true');
select tests.assert((select count(*) from public.projects) = 7, 'admin sees drafts too');
select tests.assert((select count(*) from public.contact_messages) = 1, 'admin can read contact messages');
select tests.assert((select count(*) from public.skills where name = 'Hidden Skill') = 1, 'admin sees hidden skills');

-- Project CRUD
insert into public.projects (slug, title, status) values ('admin-new', 'Admin New', 'draft');
update public.projects set status = 'published', is_featured = true where slug = 'admin-new';
select tests.assert((select status from public.projects where slug = 'admin-new') = 'published', 'admin can create and publish a project');
insert into public.project_images (project_id, storage_path, sort_order)
  select id, 'projects/a.png', 1 from public.projects where slug = 'admin-new';
select tests.assert((select count(*) from public.project_images) = 2, 'admin can add project images');
delete from public.projects where slug = 'admin-new';
select tests.assert((select count(*) from public.project_images) = 1, 'deleting a project cascades to its images');

-- Singleton updates
update public.profiles set phone = '+91 00000 00000' where id = 1;
select tests.assert((select phone from public.profiles) = '+91 00000 00000', 'admin can update profile');
update public.site_settings set animation_intensity = 'low' where id = 1;
select tests.assert((select animation_intensity from public.site_settings) = 'low', 'admin can update settings');

-- Constraint checks still apply to admins
do $$ begin
  begin
    update public.site_settings set accent_primary = 'red' where id = 1;
    raise exception 'ASSERTION FAILED: invalid colour accepted';
  exception when check_violation then raise notice 'ok - invalid accent colour rejected by constraint';
  end;
  begin
    update public.projects set github_url = 'javascript:alert(1)' where slug = 'rekami';
    raise exception 'ASSERTION FAILED: javascript: URL accepted';
  exception when check_violation then raise notice 'ok - non-http project URL rejected by constraint';
  end;
  begin
    update public.resume_metadata set is_published = true where id = '22222222-2222-2222-2222-222222222222';
    raise exception 'ASSERTION FAILED: two published resumes allowed';
  exception when unique_violation then raise notice 'ok - only one resume can be published at a time';
  end;
end $$;

-- Resume publishing swaps atomically
select public.publish_resume('22222222-2222-2222-2222-222222222222');
select tests.assert(
  (select array_agg(file_name order by file_name) from public.resume_metadata where is_published) = array['new.pdf'],
  'publish_resume publishes the new resume and unpublishes the old one');

-- Storage writes
insert into storage.objects (bucket_id, name) values ('media', 'projects/new.png');
select tests.assert(exists (select 1 from storage.objects where name = 'projects/new.png'), 'admin can upload media');
delete from storage.objects where name = 'resume/old.pdf';
select tests.assert(not exists (select 1 from storage.objects where name = 'resume/old.pdf'), 'admin can delete resume files');

-- Messages management
update public.contact_messages set status = 'read';
select tests.assert((select status from public.contact_messages limit 1) = 'read', 'admin can mark message read');

reset role;

-- =============================================================================
-- 4. Anonymous visitor after the resume swap
-- =============================================================================
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.assert((select file_name from public.resume_metadata) = 'new.pdf', 'anon now sees the newly published resume');
select tests.assert(
  (select array_agg(name) from storage.objects where bucket_id = 'resumes') = array['resume/new.pdf'],
  'anon can download only the newly published resume file');
reset role;

\echo 'ALL RLS TESTS PASSED'
