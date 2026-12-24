-- =====================================================================
-- CityFix - 010_vote_allowance.sql
-- Voting rights tied to reputation: every level has a WEEKLY vote allowance.
-- Run after 001-009. Safe to re-run.
--
--   Level (points)              Votes per week
--   newcomer      (0+)          5
--   contributor   (30+)         10
--   active        (100+)        20
--   champion      (250+)        35
--   legend        (500+)        50
--
-- Rules (enforced in the database, never in the browser):
--   * A BEFORE INSERT trigger on issue_votes counts the user's votes cast
--     since the start of the current week (Monday 00:00, database time zone)
--     and refuses the vote once the level's allowance is used up.
--   * Removing a vote frees its slot again (only current votes count).
--   * Points still come only from staff-verified actions (007), so the
--     allowance cannot be raised by the user.
--   * Admins are not limited. Trusted server-side inserts (SQL editor,
--     seed scripts: no auth.uid()) are not limited either.
--   * A per-user advisory lock stops parallel requests from going over.
-- =====================================================================

-- Allowance per level (single source of truth)
create or replace function public.vote_allowance(p_level_key text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_level_key
    when 'legend'      then 50
    when 'champion'    then 35
    when 'active'      then 20
    when 'contributor' then 10
    else                    5
  end;
$$;

grant execute on function public.vote_allowance(text) to anon, authenticated;

-- Internal: a user's total points.
create or replace function public.user_total_points(p_user_id uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(points), 0)::bigint from public.point_events where user_id = p_user_id;
$$;

revoke execute on function public.user_total_points(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Enforcement
-- ---------------------------------------------------------------------
create or replace function public.enforce_vote_allowance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer;
  v_used  integer;
begin
  -- Trusted server-side context or an administrator: no limit.
  if (select auth.uid()) is null or public.is_admin() then
    return new;
  end if;

  -- The vote time is always the server's (clients cannot backdate a vote).
  new.created_at := now();

  -- Serialise this user's concurrent votes so the count below is exact.
  perform pg_advisory_xact_lock(hashtextextended('cityfix_vote_allowance:' || new.user_id::text, 0));

  v_limit := public.vote_allowance(public.reputation_level(public.user_total_points(new.user_id)) ->> 'key');

  select count(*) into v_used
  from public.issue_votes
  where user_id = new.user_id
    and created_at >= date_trunc('week', now());

  if v_used >= v_limit then
    raise exception 'Weekly vote limit reached (% of %)', v_used, v_limit
      using errcode = 'P0001', hint = 'vote_limit_reached';
  end if;

  return new;
end;
$$;

drop trigger if exists issue_votes_allowance on public.issue_votes;
create trigger issue_votes_allowance
  before insert on public.issue_votes
  for each row execute function public.enforce_vote_allowance();

-- ---------------------------------------------------------------------
-- Read: the signed-in user's allowance for this week (null when signed out)
-- ---------------------------------------------------------------------
create or replace function public.get_my_vote_allowance()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_points bigint;
  v_level  json;
  v_limit  integer;
  v_used   integer;
begin
  if v_uid is null then
    return null;
  end if;

  v_points := public.user_total_points(v_uid);
  v_level  := public.reputation_level(v_points);
  v_limit  := public.vote_allowance(v_level ->> 'key');

  select count(*) into v_used
  from public.issue_votes
  where user_id = v_uid
    and created_at >= date_trunc('week', now());

  return json_build_object(
    'unlimited',  public.is_admin(),
    'points',     v_points,
    'level',      v_level,
    'limit',      v_limit,
    'used',       v_used,
    'remaining',  greatest(v_limit - v_used, 0),
    'next_limit', case when (v_level ->> 'next') is null then null
                       else public.vote_allowance(public.reputation_level((v_level ->> 'next')::bigint) ->> 'key') end,
    'resets_at',  date_trunc('week', now()) + interval '7 days'
  );
end;
$$;

revoke execute on function public.get_my_vote_allowance() from public, anon;
grant execute on function public.get_my_vote_allowance() to authenticated;
