import { supabase } from '../lib/supabase';

// All points, levels and badges are calculated in PostgreSQL
// (see supabase/migrations/007_reputation.sql). The browser only reads them.

export async function getUserReputation(userId) {
  const { data, error } = await supabase.rpc('get_user_reputation', { p_user_id: userId });
  if (error) throw error;
  return data;
}

// period: 'week' | 'month' | 'all'
export async function getLeaderboard(period = 'all', limit = 50) {
  const { data, error } = await supabase.rpc('get_leaderboard', { p_period: period, p_limit: limit });
  if (error) throw error;
  return data || [];
}

// The current user's own points history (RLS: own rows only).
export async function getPointHistory(userId, limit = 20) {
  const { data, error } = await supabase
    .from('point_events')
    .select('id, action, points, created_at, issue:issues!point_events_issue_id_fkey(id, report_code, title)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

// The signed-in user's weekly vote allowance (limit depends on the level).
// Enforced by a trigger in supabase/migrations/010_vote_allowance.sql.
export async function getMyVoteAllowance() {
  const { data, error } = await supabase.rpc('get_my_vote_allowance');
  if (error) throw error;
  return data;
}
