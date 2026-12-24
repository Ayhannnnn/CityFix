-- =====================================================================
-- CityFix - 006_voting_realtime.sql
-- Community voting: popularity index, vote-count repair, live updates.
-- Run after 001-005. Safe to re-run.
--
-- Voting rules already in place (001-003):
--   * UNIQUE (issue_id, user_id)      -> one vote per user per issue
--   * RLS insert: auth.uid() = user_id -> users can only vote as themselves
--   * RLS delete: auth.uid() = user_id -> users can only remove their own vote
--   * trigger sync_issue_vote_count     -> issues.vote_count stays accurate
--   * vote_count is not writable through the API (column privileges)
-- =====================================================================

-- Fast "sort by popularity" (Most supported).
create index if not exists issues_vote_count_idx
  on public.issues (vote_count desc, created_at desc);

-- One-off repair: recount every issue from the votes table so the cached
-- counter is guaranteed to match the real number of votes.
update public.issues i
set vote_count = v.real_count
from (
  select i2.id, count(iv.id)::int as real_count
  from public.issues i2
  left join public.issue_votes iv on iv.issue_id = i2.id
  group by i2.id
) v
where v.id = i.id
  and i.vote_count <> v.real_count;

-- Live updates: broadcast row changes of issues (vote_count, status, ...)
-- through Supabase Realtime. Reads still go through the issues RLS policy.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'issues'
     ) then
    alter publication supabase_realtime add table public.issues;
  end if;
end;
$$;
