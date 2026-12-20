-- =====================================================================
-- CityFix - 007_reputation.sql
-- Citizen reputation: points history, automatic rewards, badges, levels,
-- leaderboards (weekly / monthly / all time).
-- Run after 001-006. Safe to re-run.
--
-- Rules (all enforced in the database, never in the browser):
--   report_validated   +10  your report was accepted by staff
--                           (status moved to In Progress or Resolved; Rejected gives nothing)
--   report_resolved     +5  your report was resolved
--   community_support   +5  a report you supported (voted for) before it was
--                           resolved got resolved (not for your own reports)
--
--   * Points are written ONLY by SECURITY DEFINER triggers/functions.
--   * Users have no INSERT/UPDATE/DELETE privilege on point_events.
--   * UNIQUE (user_id, action, issue_id) -> each reward is given once.
--   * Deleting a report (e.g. spam) removes the points earned from it.
-- =====================================================================

create table if not exists public.point_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  issue_id    uuid not null references public.issues (id) on delete cascade,
  action      text not null check (action in ('report_validated', 'report_resolved', 'community_support')),
  points      integer not null check (points between 1 and 100),
  created_at  timestamptz not null default now(),
  constraint point_events_once unique (user_id, action, issue_id)
);

create index if not exists point_events_user_idx    on public.point_events (user_id, created_at desc);
create index if not exists point_events_created_idx on public.point_events (created_at);
create index if not exists point_events_issue_idx   on public.point_events (issue_id);

-- ---------------------------------------------------------------------
-- Security: read your own history (admins: everyone). No writes via API.
-- ---------------------------------------------------------------------
alter table public.point_events enable row level security;
revoke all on public.point_events from anon, authenticated;
grant select on public.point_events to authenticated;

drop policy if exists "Users read their own points, admins read all" on public.point_events;
create policy "Users read their own points, admins read all"
  on public.point_events for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- ---------------------------------------------------------------------
-- Point values and levels (single source of truth)
-- ---------------------------------------------------------------------
create or replace function public.point_value(p_action text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_action
    when 'report_validated'  then 10
    when 'report_resolved'   then 5
    when 'community_support' then 5
  end;
$$;

-- Levels: newcomer 0+, contributor 30+, active 100+, champion 250+, legend 500+
create or replace function public.reputation_level(p_points bigint)
returns json
language sql
immutable
set search_path = ''
as $$
  select case
    when p_points >= 500 then json_build_object('key', 'legend',      'min', 500, 'next', null)
    when p_points >= 250 then json_build_object('key', 'champion',    'min', 250, 'next', 500)
    when p_points >= 100 then json_build_object('key', 'active',      'min', 100, 'next', 250)
    when p_points >= 30  then json_build_object('key', 'contributor', 'min', 30,  'next', 100)
    else                      json_build_object('key', 'newcomer',    'min', 0,   'next', 30)
  end;
$$;

-- ---------------------------------------------------------------------
-- Internal: give a reward once. NOT callable through the API.
-- ---------------------------------------------------------------------
create or replace function public.award_points(p_user_id uuid, p_issue_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null or p_issue_id is null then
    return;
  end if;
  insert into public.point_events (user_id, issue_id, action, points)
  values (p_user_id, p_issue_id, p_action, public.point_value(p_action))
  on conflict on constraint point_events_once do nothing;
end;
$$;

revoke execute on function public.award_points(uuid, uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Automatic rewards when staff change a report's status.
-- (Status can only be changed by admins / assigned department operators
--  through admin_update_issue_status, so every reward is staff-verified.)
-- ---------------------------------------------------------------------
create or replace function public.issue_status_rewards()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is not distinct from old.status then
    return null;
  end if;

  if new.status in ('in_progress', 'resolved') then
    perform public.award_points(new.user_id, new.id, 'report_validated');
  end if;

  if new.status = 'resolved' then
    perform public.award_points(new.user_id, new.id, 'report_resolved');

    -- Everyone who supported the report before it was resolved
    insert into public.point_events (user_id, issue_id, action, points)
    select v.user_id, new.id, 'community_support', public.point_value('community_support')
    from public.issue_votes v
    where v.issue_id = new.id
      and v.user_id is distinct from new.user_id
    on conflict on constraint point_events_once do nothing;
  end if;

  return null;
end;
$$;

drop trigger if exists issues_status_rewards on public.issues;
create trigger issues_status_rewards
  after update of status on public.issues
  for each row execute function public.issue_status_rewards();

-- ---------------------------------------------------------------------
-- Public read functions
-- ---------------------------------------------------------------------

-- Reputation summary for one user: totals, level, badges.
create or replace function public.get_user_reputation(p_user_id uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with c as (
    select
      coalesce(sum(points), 0)::bigint                                                   as total,
      coalesce(sum(points) filter (where created_at >= date_trunc('week', now())), 0)    as week,
      coalesce(sum(points) filter (where created_at >= date_trunc('month', now())), 0)   as month,
      count(*) filter (where action = 'report_validated')                                as validated,
      count(*) filter (where action = 'report_resolved')                                 as resolved,
      count(*) filter (where action = 'community_support')                               as support
    from public.point_events
    where user_id = p_user_id
  ),
  ranked as (
    select user_id, rank() over (order by sum(points) desc) as r
    from public.point_events
    group by user_id
  )
  select json_build_object(
    'total',             c.total,
    'week',              c.week,
    'month',             c.month,
    'validated_reports', c.validated,
    'resolved_reports',  c.resolved,
    'community_support', c.support,
    'level',             public.reputation_level(c.total),
    'rank',              (select r from ranked where user_id = p_user_id),
    'badges', coalesce((
      select json_agg(b.key order by b.ord)
      from (values
        (1, 'first_report',     c.validated >= 1),
        (2, 'active_citizen',   c.validated >= 5),
        (3, 'community_helper', c.support   >= 3),
        (4, 'problem_solver',   c.resolved  >= 3),
        (5, 'city_guardian',    c.total     >= 250)
      ) as b(ord, key, earned)
      where b.earned
    ), '[]'::json)
  )
  from c;
$$;

grant execute on function public.get_user_reputation(uuid) to anon, authenticated;

-- Leaderboard: p_period = 'week' | 'month' | 'all'. Only public fields.
create or replace function public.get_leaderboard(p_period text default 'all', p_limit integer default 20)
returns table (
  rank         bigint,
  user_id      uuid,
  full_name    text,
  points       bigint,
  total_points bigint,
  level        json
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz;
begin
  v_since := case p_period
    when 'week'  then date_trunc('week', now())
    when 'month' then date_trunc('month', now())
    when 'all'   then '-infinity'::timestamptz
  end;
  if v_since is null then
    raise exception 'Invalid period: %', p_period using errcode = '22023';
  end if;

  return query
  with period_points as (
    select e.user_id, sum(e.points)::bigint as pts
    from public.point_events e
    where e.created_at >= v_since
    group by e.user_id
  ),
  all_points as (
    select e.user_id, sum(e.points)::bigint as pts
    from public.point_events e
    group by e.user_id
  )
  select
    rank() over (order by pp.pts desc)::bigint,
    pp.user_id,
    p.full_name,
    pp.pts,
    ap.pts,
    public.reputation_level(ap.pts)
  from period_points pp
  join all_points ap on ap.user_id = pp.user_id
  join public.profiles p on p.id = pp.user_id
  order by pp.pts desc, p.full_name
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
end;
$$;

grant execute on function public.get_leaderboard(text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Backfill rewards for reports that were already validated / resolved.
-- ---------------------------------------------------------------------
insert into public.point_events (user_id, issue_id, action, points, created_at)
select i.user_id, i.id, 'report_validated', public.point_value('report_validated'),
       coalesce((select min(u.created_at) from public.issue_updates u
                 where u.issue_id = i.id and u.new_status in ('in_progress', 'resolved')), now())
from public.issues i
where i.user_id is not null and i.status in ('in_progress', 'resolved')
on conflict on constraint point_events_once do nothing;

insert into public.point_events (user_id, issue_id, action, points, created_at)
select i.user_id, i.id, 'report_resolved', public.point_value('report_resolved'),
       coalesce((select max(u.created_at) from public.issue_updates u
                 where u.issue_id = i.id and u.new_status = 'resolved'), now())
from public.issues i
where i.user_id is not null and i.status = 'resolved'
on conflict on constraint point_events_once do nothing;

insert into public.point_events (user_id, issue_id, action, points, created_at)
select v.user_id, i.id, 'community_support', public.point_value('community_support'), r.resolved_on
from public.issues i
join lateral (
  select coalesce(max(u.created_at), now()) as resolved_on
  from public.issue_updates u
  where u.issue_id = i.id and u.new_status = 'resolved'
) r on true
join public.issue_votes v on v.issue_id = i.id
where i.status = 'resolved'
  and v.user_id is distinct from i.user_id
  and v.created_at <= r.resolved_on
on conflict on constraint point_events_once do nothing;
