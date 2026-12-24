-- =====================================================================
-- CityFix - 009_integrations.sql
-- Architecture for FUTURE integrations with municipal / government APIs.
-- Run after 001-008. Safe to re-run.
--
-- NOTHING IS SENT ANYWHERE BY THIS MIGRATION OR BY THE CITYFIX FRONTEND.
--
-- Design (outbox pattern):
--   integration_endpoints  one row per external system. Disabled by default.
--                          It can only be enabled after a real, authorized
--                          partnership is recorded (CHECK constraint).
--   integration_outbox     events waiting to be delivered. Rows are created
--                          ONLY for enabled + verified endpoints.
--   A future server-side dispatcher (e.g. a Supabase Edge Function using
--   secrets from Supabase Vault) would read pending rows and deliver them.
--   See docs/INTEGRATIONS.md. No dispatcher is included on purpose.
--
-- Privacy: the payload contains report data only - never the reporter's
-- name, e-mail or user id.
-- =====================================================================

create table if not exists public.integration_endpoints (
  id                    uuid primary key default gen_random_uuid(),
  department_id         uuid not null references public.departments (id) on delete cascade,
  name                  text not null check (char_length(trim(name)) between 2 and 120),
  provider              text not null check (char_length(trim(provider)) between 2 and 120),
  endpoint_url          text check (endpoint_url is null or endpoint_url ~ '^https://'),
  event_types           text[] not null default array['issue.assigned', 'issue.status_changed'],
  -- Name of a secret stored in Supabase Vault / Edge Function env.
  -- The secret value itself is NEVER stored in this table.
  secret_name           text check (secret_name is null or secret_name ~ '^[A-Z0-9_]{3,64}$'),
  partnership_verified  boolean not null default false,
  partnership_reference text check (partnership_reference is null or char_length(partnership_reference) <= 200),
  is_enabled            boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  -- An integration cannot be switched on without a recorded, verified partnership.
  constraint integration_requires_partnership check (
    not is_enabled
    or (partnership_verified and partnership_reference is not null
        and endpoint_url is not null and secret_name is not null)
  )
);

create index if not exists integration_endpoints_dept_idx on public.integration_endpoints (department_id);

drop trigger if exists integration_endpoints_set_updated_at on public.integration_endpoints;
create trigger integration_endpoints_set_updated_at
  before update on public.integration_endpoints
  for each row execute function public.set_updated_at();

create table if not exists public.integration_outbox (
  id           uuid primary key default gen_random_uuid(),
  endpoint_id  uuid not null references public.integration_endpoints (id) on delete cascade,
  issue_id     uuid references public.issues (id) on delete cascade,
  event_type   text not null check (event_type in ('issue.assigned', 'issue.status_changed')),
  payload      jsonb not null,
  status       text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'cancelled')),
  attempts     integer not null default 0 check (attempts >= 0),
  last_error   text,
  created_at   timestamptz not null default now(),
  sent_at      timestamptz
);

create index if not exists integration_outbox_pending_idx on public.integration_outbox (created_at)
  where status = 'pending';

-- ---------------------------------------------------------------------
-- Admin-only access (configuration is sensitive).
-- ---------------------------------------------------------------------
alter table public.integration_endpoints enable row level security;
alter table public.integration_outbox    enable row level security;

revoke all on public.integration_endpoints, public.integration_outbox from anon, authenticated;
grant select, insert, update, delete on public.integration_endpoints to authenticated;
grant select, update on public.integration_outbox to authenticated;

drop policy if exists "Admins manage integration endpoints" on public.integration_endpoints;
create policy "Admins manage integration endpoints" on public.integration_endpoints
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read and cancel outbox events" on public.integration_outbox;
create policy "Admins read and cancel outbox events" on public.integration_outbox
  for select to authenticated using (public.is_admin());
drop policy if exists "Admins update outbox events" on public.integration_outbox;
create policy "Admins update outbox events" on public.integration_outbox
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Payload: report data only, no personal data.
-- ---------------------------------------------------------------------
create or replace function public.build_integration_payload(p_issue public.issues, p_event text)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'event',             p_event,
    'sent_by',           'CityFix',
    'report_id',         p_issue.report_code,
    'issue_uuid',        p_issue.id,
    'title',             p_issue.title,
    'description',       p_issue.description,
    'category',          p_issue.category,
    'priority',          p_issue.priority,
    'status',            p_issue.status,
    'address',           p_issue.address,
    'latitude',          p_issue.latitude,
    'longitude',         p_issue.longitude,
    'image_url',         p_issue.image_url,
    'community_votes',   p_issue.vote_count,
    'assigned_at',       p_issue.assigned_at,
    'response_due_at',   p_issue.response_due_at,
    'resolution_due_at', p_issue.resolution_due_at,
    'created_at',        p_issue.created_at
  );
$$;

revoke execute on function public.build_integration_payload(public.issues, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Queue events ONLY for enabled + verified endpoints of the department.
-- With no such endpoint (the default), nothing is queued.
-- ---------------------------------------------------------------------
create or replace function public.queue_integration_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event text;
begin
  if new.department_id is null then
    return null;
  end if;

  if new.department_id is distinct from old.department_id then
    v_event := 'issue.assigned';
  elsif new.status is distinct from old.status then
    v_event := 'issue.status_changed';
  else
    return null;
  end if;

  insert into public.integration_outbox (endpoint_id, issue_id, event_type, payload)
  select e.id, new.id, v_event, public.build_integration_payload(new, v_event)
  from public.integration_endpoints e
  where e.department_id = new.department_id
    and e.is_enabled
    and e.partnership_verified
    and v_event = any (e.event_types);

  return null;
end;
$$;

drop trigger if exists issues_queue_integration_events on public.issues;
create trigger issues_queue_integration_events
  after update of department_id, status on public.issues
  for each row execute function public.queue_integration_events();

notify pgrst, 'reload schema';
