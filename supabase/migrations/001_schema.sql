-- =====================================================================
-- CityFix - 001_schema.sql
-- Tables, constraints, indexes and timestamp triggers.
-- Run this first in the Supabase SQL Editor.
-- =====================================================================

-- ---------------------------------------------------------------------
-- PROFILES (1:1 with auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 100),
  email       text,
  role        text not null default 'citizen' check (role in ('citizen', 'admin')),
  avatar_url  text,
  created_at  timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);

-- ---------------------------------------------------------------------
-- ISSUES
-- report_code is the human-friendly unique report ID (e.g. CF-00042).
-- user_id is nullable so that demo seed data does not need fake users.
-- ---------------------------------------------------------------------
create sequence if not exists public.issue_report_seq start 1;

create table if not exists public.issues (
  id           uuid primary key default gen_random_uuid(),
  report_code  text not null unique
               default ('CF-' || lpad(nextval('public.issue_report_seq')::text, 5, '0')),
  user_id      uuid references public.profiles (id) on delete set null default auth.uid(),
  title        text not null check (char_length(trim(title)) between 5 and 120),
  description  text not null check (char_length(trim(description)) between 20 and 2000),
  category     text not null check (category in (
                 'pothole', 'streetlight', 'garbage', 'sidewalk',
                 'water_leak', 'traffic_signal', 'other')),
  address      text not null check (char_length(trim(address)) between 3 and 255),
  latitude     double precision not null check (latitude between -90 and 90),
  longitude    double precision not null check (longitude between -180 and 180),
  image_url    text,
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status       text not null default 'pending'
               check (status in ('pending', 'in_progress', 'resolved', 'rejected')),
  vote_count   integer not null default 0 check (vote_count >= 0),
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists issues_status_idx     on public.issues (status);
create index if not exists issues_category_idx   on public.issues (category);
create index if not exists issues_priority_idx   on public.issues (priority);
create index if not exists issues_user_id_idx    on public.issues (user_id);
create index if not exists issues_created_at_idx on public.issues (created_at desc);

-- ---------------------------------------------------------------------
-- ISSUE UPDATES (status history / admin notes)
-- ---------------------------------------------------------------------
create table if not exists public.issue_updates (
  id          uuid primary key default gen_random_uuid(),
  issue_id    uuid not null references public.issues (id) on delete cascade,
  admin_id    uuid references public.profiles (id) on delete set null,
  old_status  text check (old_status in ('pending', 'in_progress', 'resolved', 'rejected')),
  new_status  text not null check (new_status in ('pending', 'in_progress', 'resolved', 'rejected')),
  note        text check (note is null or char_length(note) <= 1000),
  created_at  timestamptz not null default now()
);

create index if not exists issue_updates_issue_idx on public.issue_updates (issue_id, created_at);

-- ---------------------------------------------------------------------
-- ISSUE VOTES (one vote per user per issue)
-- ---------------------------------------------------------------------
create table if not exists public.issue_votes (
  id          uuid primary key default gen_random_uuid(),
  issue_id    uuid not null references public.issues (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  created_at  timestamptz not null default now(),
  constraint issue_votes_one_per_user unique (issue_id, user_id)
);

create index if not exists issue_votes_user_idx on public.issue_votes (user_id);

-- ---------------------------------------------------------------------
-- updated_at trigger (only for real content changes, not vote counters)
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists issues_set_updated_at on public.issues;
create trigger issues_set_updated_at
  before update of title, description, category, address, latitude, longitude,
                   image_url, priority, status
  on public.issues
  for each row execute function public.set_updated_at();
