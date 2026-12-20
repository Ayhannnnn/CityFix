-- =====================================================================
-- CityFix - 003_rls_policies.sql
-- Row Level Security + column privileges. Security lives HERE, not in React.
-- =====================================================================

alter table public.profiles      enable row level security;
alter table public.issues        enable row level security;
alter table public.issue_updates enable row level security;
alter table public.issue_votes   enable row level security;

-- ---------------------------------------------------------------------
-- Column privileges
-- Supabase grants ALL on public tables to anon/authenticated by default.
-- We narrow that down so sensitive columns can never be written (or read)
-- through the API, regardless of RLS.
-- ---------------------------------------------------------------------

-- profiles: email is private; only name/avatar are editable; no insert/delete via API
revoke all on public.profiles from anon, authenticated;
grant select (id, full_name, avatar_url, role, created_at) on public.profiles to anon, authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

-- issues: citizens can never write status, vote_count, is_demo, report_code
revoke insert, update, delete, truncate, references, trigger on public.issues from anon, authenticated;
grant select on public.issues to anon, authenticated;
grant insert (user_id, title, description, category, address, latitude, longitude, image_url, priority)
  on public.issues to authenticated;
grant update (title, description, category, address, latitude, longitude, image_url, priority)
  on public.issues to authenticated;
grant delete on public.issues to authenticated;
-- report_code default uses this sequence
grant usage, select on sequence public.issue_report_seq to authenticated;

-- issue_updates: read-only for everyone; admins insert (normally via RPC)
revoke all on public.issue_updates from anon, authenticated;
grant select on public.issue_updates to anon, authenticated;
grant insert (issue_id, admin_id, old_status, new_status, note) on public.issue_updates to authenticated;

-- issue_votes
revoke all on public.issue_votes from anon, authenticated;
grant select on public.issue_votes to anon, authenticated;
grant insert (issue_id, user_id) on public.issue_votes to authenticated;
grant delete on public.issue_votes to authenticated;

-- ---------------------------------------------------------------------
-- PROFILES policies
-- ---------------------------------------------------------------------
drop policy if exists "Public profile fields are viewable by everyone" on public.profiles;
create policy "Public profile fields are viewable by everyone"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
-- No insert policy: profiles are created by the handle_new_user trigger.
-- No delete policy: profiles are removed with the auth user (cascade).

-- ---------------------------------------------------------------------
-- ISSUES policies
-- Status rule: citizens may edit/delete their own report only while it is
-- still 'pending'. Admins may delete any report. Status changes go through
-- admin_update_issue_status() (citizens have no UPDATE privilege on status).
-- ---------------------------------------------------------------------
drop policy if exists "Issues are viewable by everyone" on public.issues;
create policy "Issues are viewable by everyone"
  on public.issues for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can create their own issues" on public.issues;
create policy "Authenticated users can create their own issues"
  on public.issues for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
    and is_demo = false
    and vote_count = 0
  );

drop policy if exists "Owners can update their pending issues" on public.issues;
create policy "Owners can update their pending issues"
  on public.issues for update
  to authenticated
  using ((select auth.uid()) = user_id and status = 'pending')
  with check ((select auth.uid()) = user_id and status = 'pending');

drop policy if exists "Owners can delete their pending issues" on public.issues;
create policy "Owners can delete their pending issues"
  on public.issues for delete
  to authenticated
  using ((select auth.uid()) = user_id and status = 'pending');

drop policy if exists "Admins can delete any issue" on public.issues;
create policy "Admins can delete any issue"
  on public.issues for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- ISSUE_UPDATES policies
-- ---------------------------------------------------------------------
drop policy if exists "Issue history is viewable by everyone" on public.issue_updates;
create policy "Issue history is viewable by everyone"
  on public.issue_updates for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can create issue updates" on public.issue_updates;
create policy "Only admins can create issue updates"
  on public.issue_updates for insert
  to authenticated
  with check (public.is_admin() and admin_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- ISSUE_VOTES policies (uniqueness enforced by a UNIQUE constraint)
-- ---------------------------------------------------------------------
drop policy if exists "Votes are viewable by everyone" on public.issue_votes;
create policy "Votes are viewable by everyone"
  on public.issue_votes for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can vote as themselves" on public.issue_votes;
create policy "Users can vote as themselves"
  on public.issue_votes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove their own vote" on public.issue_votes;
create policy "Users can remove their own vote"
  on public.issue_votes for delete
  to authenticated
  using ((select auth.uid()) = user_id);
