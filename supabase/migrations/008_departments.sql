-- =====================================================================
-- CityFix - 008_departments.sql
-- Department management: departments, category routing, operators,
-- report assignments with history, response/resolution deadlines.
-- Run after 001-007. Safe to re-run.
--
-- IMPORTANT: CityFix is NOT officially connected to any government body.
-- Departments created by seed_departments.sql are fictional (is_demo = true).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------
create table if not exists public.departments (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique check (code ~ '^[a-z0-9_-]{2,40}$'),
  name              text not null check (char_length(trim(name)) between 2 and 120),
  description       text check (description is null or char_length(description) <= 1000),
  contact_email     text check (contact_email is null or contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  response_hours    integer not null default 48  check (response_hours between 1 and 2160),
  resolution_hours  integer not null default 336 check (resolution_hours between 1 and 8760),
  is_demo           boolean not null default false,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

drop trigger if exists departments_set_updated_at on public.departments;
create trigger departments_set_updated_at
  before update on public.departments
  for each row execute function public.set_updated_at();

-- Default department for each category (used to suggest assignments).
create table if not exists public.department_categories (
  category       text primary key check (category in (
                   'pothole', 'streetlight', 'garbage', 'sidewalk',
                   'water_leak', 'traffic_signal', 'other')),
  department_id  uuid not null references public.departments (id) on delete cascade
);

create index if not exists department_categories_dept_idx on public.department_categories (department_id);

-- Authorized department operators.
create table if not exists public.department_members (
  department_id  uuid not null references public.departments (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  added_by       uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  primary key (department_id, user_id)
);

create index if not exists department_members_user_idx on public.department_members (user_id);

-- Assignment fields on issues (not writable by citizens: see column grants in 003).
alter table public.issues add column if not exists department_id     uuid references public.departments (id) on delete set null;
alter table public.issues add column if not exists assigned_at       timestamptz;
alter table public.issues add column if not exists response_due_at   timestamptz;
alter table public.issues add column if not exists resolution_due_at timestamptz;
alter table public.issues add column if not exists first_response_at timestamptz;
alter table public.issues add column if not exists resolved_at       timestamptz;

create index if not exists issues_department_idx on public.issues (department_id);
create index if not exists issues_open_deadline_idx on public.issues (resolution_due_at)
  where status in ('pending', 'in_progress');

-- Assignment history.
create table if not exists public.issue_assignments (
  id                      uuid primary key default gen_random_uuid(),
  issue_id                uuid not null references public.issues (id) on delete cascade,
  department_id           uuid references public.departments (id) on delete set null,
  previous_department_id  uuid references public.departments (id) on delete set null,
  assigned_by             uuid references public.profiles (id) on delete set null,
  note                    text check (note is null or char_length(note) <= 1000),
  created_at              timestamptz not null default now()
);

create index if not exists issue_assignments_issue_idx on public.issue_assignments (issue_id, created_at);

-- ---------------------------------------------------------------------
-- Track first response and resolution time automatically.
-- ---------------------------------------------------------------------
create or replace function public.track_issue_timing()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if old.status = 'pending' and new.first_response_at is null then
      new.first_response_at := now();
    end if;
    if new.status = 'resolved' then
      new.resolved_at := now();
    elsif old.status = 'resolved' then
      new.resolved_at := null;   -- reopened
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists issues_track_timing on public.issues;
create trigger issues_track_timing
  before update of status on public.issues
  for each row execute function public.track_issue_timing();

-- Backfill timing for existing reports from the status history.
update public.issues i
set resolved_at = (select max(u.created_at) from public.issue_updates u
                   where u.issue_id = i.id and u.new_status = 'resolved')
where i.status = 'resolved' and i.resolved_at is null;

update public.issues i
set first_response_at = (select min(u.created_at) from public.issue_updates u
                         where u.issue_id = i.id and u.old_status = 'pending' and u.new_status <> 'pending')
where i.status <> 'pending' and i.first_response_at is null;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.is_department_operator(p_department_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_department_id is not null and exists (
    select 1 from public.department_members
    where department_id = p_department_id and user_id = auth.uid()
  );
$$;

revoke execute on function public.is_department_operator(uuid) from public;
grant execute on function public.is_department_operator(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.departments           enable row level security;
alter table public.department_categories enable row level security;
alter table public.department_members    enable row level security;
alter table public.issue_assignments     enable row level security;

revoke all on public.departments, public.department_categories,
              public.department_members, public.issue_assignments from anon, authenticated;

grant select on public.departments, public.department_categories, public.issue_assignments to anon, authenticated;
grant insert, update, delete on public.departments, public.department_categories to authenticated;
grant select, delete on public.department_members to authenticated;

-- departments
drop policy if exists "Departments are public" on public.departments;
create policy "Departments are public" on public.departments
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage departments" on public.departments;
create policy "Admins manage departments" on public.departments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- category routing
drop policy if exists "Category routing is public" on public.department_categories;
create policy "Category routing is public" on public.department_categories
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage category routing" on public.department_categories;
create policy "Admins manage category routing" on public.department_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- members: operators see their own memberships, admins see and remove all.
-- (Adding members goes through admin_add_department_member below.)
drop policy if exists "Members see own membership, admins see all" on public.department_members;
create policy "Members see own membership, admins see all" on public.department_members
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "Admins remove members" on public.department_members;
create policy "Admins remove members" on public.department_members
  for delete to authenticated using (public.is_admin());

-- assignment history: public (transparency), written only by the RPC
drop policy if exists "Assignment history is public" on public.issue_assignments;
create policy "Assignment history is public" on public.issue_assignments
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------
-- RPC: assign a report to a department (admins only)
-- Deadlines are counted from the moment of assignment.
-- Pass NULL as department to unassign.
-- ---------------------------------------------------------------------
create or replace function public.admin_assign_department(
  p_issue_id      uuid,
  p_department_id uuid,
  p_note          text default null
)
returns public.issue_assignments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_previous   uuid;
  v_response   integer;
  v_resolution integer;
  v_active     boolean;
  v_row        public.issue_assignments;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can assign reports to departments' using errcode = '42501';
  end if;

  select department_id into v_previous from public.issues where id = p_issue_id for update;
  if not found then
    raise exception 'Report not found' using errcode = 'P0002';
  end if;

  if p_department_id is not null then
    select response_hours, resolution_hours, is_active
      into v_response, v_resolution, v_active
    from public.departments where id = p_department_id;
    if not found then
      raise exception 'Department not found' using errcode = 'P0002';
    end if;
    if not v_active then
      raise exception 'Department is not active' using errcode = '22023';
    end if;
  end if;

  if v_previous is not distinct from p_department_id then
    raise exception 'Report is already assigned to this department' using errcode = '22023';
  end if;

  update public.issues
  set department_id     = p_department_id,
      assigned_at       = case when p_department_id is null then null else now() end,
      response_due_at   = case when p_department_id is null then null else now() + make_interval(hours => v_response) end,
      resolution_due_at = case when p_department_id is null then null else now() + make_interval(hours => v_resolution) end
  where id = p_issue_id;

  insert into public.issue_assignments (issue_id, department_id, previous_department_id, assigned_by, note)
  values (p_issue_id, p_department_id, v_previous, auth.uid(), nullif(trim(coalesce(p_note, '')), ''))
  returning * into v_row;

  return v_row;
end;
$$;

revoke execute on function public.admin_assign_department(uuid, uuid, text) from public, anon;
grant execute on function public.admin_assign_department(uuid, uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- RPC: add an operator to a department by e-mail (admins only).
-- E-mails are private, so the lookup happens here, server-side.
-- ---------------------------------------------------------------------
create or replace function public.admin_add_department_member(p_department_id uuid, p_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can manage department members' using errcode = '42501';
  end if;
  if not exists (select 1 from public.departments where id = p_department_id) then
    raise exception 'Department not found' using errcode = 'P0002';
  end if;

  select id into v_user from public.profiles where lower(email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'No user with this e-mail' using errcode = 'P0002';
  end if;

  insert into public.department_members (department_id, user_id, added_by)
  values (p_department_id, v_user, auth.uid())
  on conflict do nothing;

  return v_user;
end;
$$;

revoke execute on function public.admin_add_department_member(uuid, text) from public, anon;
grant execute on function public.admin_add_department_member(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- Status changes: admins OR operators of the assigned department.
-- (Replaces the version from 005; same signature.)
-- ---------------------------------------------------------------------
create or replace function public.admin_update_issue_status(
  p_issue_id           uuid,
  p_new_status         text,
  p_note               text default null,
  p_resolved_image_url text default null
)
returns public.issue_updates
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_status text;
  v_department uuid;
  v_note       text := nullif(trim(coalesce(p_note, '')), '');
  v_image      text := nullif(trim(coalesce(p_resolved_image_url, '')), '');
  v_row        public.issue_updates;
begin
  select status, department_id into v_old_status, v_department
  from public.issues where id = p_issue_id for update;
  if not found then
    raise exception 'Report not found' using errcode = 'P0002';
  end if;

  if not (public.is_admin() or public.is_department_operator(v_department)) then
    raise exception 'Only administrators or the assigned department can change report status' using errcode = '42501';
  end if;

  if p_new_status not in ('pending', 'in_progress', 'resolved', 'rejected') then
    raise exception 'Invalid status: %', p_new_status using errcode = '22023';
  end if;

  if v_image is not null then
    if p_new_status <> 'resolved' then
      raise exception 'An after photo can only be added to resolved reports' using errcode = '22023';
    end if;
    if v_image !~ '^https?://' then
      raise exception 'Invalid image URL' using errcode = '22023';
    end if;
  end if;

  if v_old_status = p_new_status and v_note is null and v_image is null then
    raise exception 'Choose a different status or add a note' using errcode = '22023';
  end if;

  update public.issues
  set status             = p_new_status,
      resolved_image_url = coalesce(v_image, resolved_image_url)
  where id = p_issue_id
    and (status <> p_new_status or v_image is not null);

  insert into public.issue_updates (issue_id, admin_id, old_status, new_status, note, image_url)
  values (p_issue_id, auth.uid(), v_old_status, p_new_status, v_note, v_image)
  returning * into v_row;

  return v_row;
end;
$$;

revoke execute on function public.admin_update_issue_status(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_issue_status(uuid, text, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- Department statistics (aggregates only).
-- ---------------------------------------------------------------------
create or replace function public.get_department_stats()
returns table (
  department_id        uuid,
  open_count           bigint,
  overdue_count        bigint,
  due_soon_count       bigint,
  resolved_count       bigint,
  avg_resolution_hours numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    d.id,
    count(i.id) filter (where i.status in ('pending', 'in_progress')),
    count(i.id) filter (where i.status in ('pending', 'in_progress') and i.resolution_due_at < now()),
    count(i.id) filter (where i.status in ('pending', 'in_progress')
                          and i.resolution_due_at between now() and now() + interval '48 hours'),
    count(i.id) filter (where i.status = 'resolved'),
    round((avg(extract(epoch from (i.resolved_at - i.assigned_at)) / 3600)
           filter (where i.status = 'resolved' and i.resolved_at > i.assigned_at))::numeric, 1)
  from public.departments d
  left join public.issues i on i.department_id = d.id
  group by d.id;
$$;

grant execute on function public.get_department_stats() to anon, authenticated;

notify pgrst, 'reload schema';
