-- =====================================================================
-- CityFix - 002_functions_triggers.sql
-- Helper functions, profile creation, vote counter, admin RPC, stats.
-- =====================================================================

-- ---------------------------------------------------------------------
-- is_admin(): checked inside RLS policies and RPCs.
-- SECURITY DEFINER so it can read the role without recursive RLS checks.
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- Create a profile automatically for every new auth user.
-- The role is ALWAYS 'citizen' - metadata sent from the browser is ignored
-- for the role, so nobody can sign up as an admin.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)), 100),
    new.email,
    'citizen'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users that existed before this migration.
insert into public.profiles (id, full_name, email, role)
select u.id,
       left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)), 100),
       u.email,
       'citizen'
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Defense in depth: block role / id / email changes from API roles.
-- (Column privileges in 003 already prevent this; this trigger makes the
-- rule explicit.) Trusted server-side processes (SQL editor, service role)
-- run as other database roles and are allowed.
-- ---------------------------------------------------------------------
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.role is distinct from old.role then
      raise exception 'You are not allowed to change user roles' using errcode = '42501';
    end if;
    if new.id is distinct from old.id or new.email is distinct from old.email then
      raise exception 'You are not allowed to change this field' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------
-- Keep issues.vote_count in sync with issue_votes.
-- ---------------------------------------------------------------------
create or replace function public.sync_issue_vote_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.issues set vote_count = vote_count + 1 where id = new.issue_id;
  elsif tg_op = 'DELETE' then
    update public.issues set vote_count = greatest(vote_count - 1, 0) where id = old.issue_id;
  end if;
  return null;
end;
$$;

drop trigger if exists issue_votes_sync_count on public.issue_votes;
create trigger issue_votes_sync_count
  after insert or delete on public.issue_votes
  for each row execute function public.sync_issue_vote_count();

-- ---------------------------------------------------------------------
-- admin_update_issue_status(): the ONLY way to change a report's status.
-- Verifies admin rights server-side, updates the issue and writes an
-- issue_updates history record in the same transaction.
-- Passing the current status with a note just adds an admin note.
-- ---------------------------------------------------------------------
create or replace function public.admin_update_issue_status(
  p_issue_id   uuid,
  p_new_status text,
  p_note       text default null
)
returns public.issue_updates
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_status text;
  v_note       text := nullif(trim(coalesce(p_note, '')), '');
  v_row        public.issue_updates;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can change report status' using errcode = '42501';
  end if;

  if p_new_status not in ('pending', 'in_progress', 'resolved', 'rejected') then
    raise exception 'Invalid status: %', p_new_status using errcode = '22023';
  end if;

  select status into v_old_status from public.issues where id = p_issue_id for update;
  if not found then
    raise exception 'Report not found' using errcode = 'P0002';
  end if;

  if v_old_status = p_new_status and v_note is null then
    raise exception 'Choose a different status or add a note' using errcode = '22023';
  end if;

  if v_old_status <> p_new_status then
    update public.issues set status = p_new_status where id = p_issue_id;
  end if;

  insert into public.issue_updates (issue_id, admin_id, old_status, new_status, note)
  values (p_issue_id, auth.uid(), v_old_status, p_new_status, v_note)
  returning * into v_row;

  return v_row;
end;
$$;

revoke execute on function public.admin_update_issue_status(uuid, text, text) from public, anon;
grant execute on function public.admin_update_issue_status(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- get_issue_stats(): public aggregate statistics (landing page, dashboards).
-- ---------------------------------------------------------------------
create or replace function public.get_issue_stats()
returns json
language sql
stable
set search_path = ''
as $$
  select json_build_object(
    'total',         count(*),
    'pending',       count(*) filter (where status = 'pending'),
    'in_progress',   count(*) filter (where status = 'in_progress'),
    'resolved',      count(*) filter (where status = 'resolved'),
    'rejected',      count(*) filter (where status = 'rejected'),
    'high_priority', count(*) filter (where priority = 'high' and status in ('pending', 'in_progress')),
    'total_votes',   coalesce(sum(vote_count), 0),
    'by_category',   coalesce((
                       select json_object_agg(category, n)
                       from (select category, count(*) as n from public.issues group by category) c
                     ), '{}'::json)
  )
  from public.issues;
$$;

grant execute on function public.get_issue_stats() to anon, authenticated;
