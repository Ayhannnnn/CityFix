import { supabase } from '../lib/supabase';
import { PAGE_SIZE } from '../utils/constants';

// Explicit FK hints: other tables (votes, points, assignments) also link issues to
// profiles/departments, so PostgREST must be told which relationship to use.
const ISSUE_SELECT = '*, reporter:profiles!issues_user_id_fkey(full_name), department:departments!issues_department_id_fkey(id, code, name, is_demo)';

// Remove characters that have special meaning in PostgREST filter strings.
function cleanSearch(text = '') {
  return text.replace(/[,()"%*\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

function applyFilters(query, { search, category, status, priority, userId, departmentId, openOnly, overdueOnly } = {}) {
  const q = cleanSearch(search);
  if (q) query = query.or(`title.ilike."%${q}%",address.ilike."%${q}%",report_code.ilike."%${q}%"`);
  if (category) query = query.eq('category', category);
  if (status) query = query.eq('status', status);
  if (priority) query = query.eq('priority', priority);
  if (userId) query = query.eq('user_id', userId);
  if (departmentId === 'none') query = query.is('department_id', null);
  else if (departmentId) query = query.eq('department_id', departmentId);
  if (openOnly || overdueOnly) query = query.in('status', ['pending', 'in_progress']);
  if (overdueOnly) query = query.lt('resolution_due_at', new Date().toISOString());
  return query;
}

function applySort(query, sort) {
  if (sort === 'oldest') return query.order('created_at', { ascending: true });
  if (sort === 'deadline') {
    return query.order('resolution_due_at', { ascending: true, nullsFirst: false }).order('created_at', { ascending: true });
  }
  if (sort === 'most_voted') {
    return query.order('vote_count', { ascending: false }).order('created_at', { ascending: false });
  }
  return query.order('created_at', { ascending: false });
}

export async function getIssues({ page = 0, pageSize = PAGE_SIZE, sort = 'newest', ...filters } = {}) {
  let query = supabase.from('issues').select(ISSUE_SELECT, { count: 'exact' });
  query = applySort(applyFilters(query, filters), sort);
  const from = page * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { data: data || [], count: count || 0 };
}

export async function getRecentIssues(limit = 6) {
  const { data, error } = await supabase
    .from('issues')
    .select(ISSUE_SELECT)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function getIssueById(id) {
  const { data, error } = await supabase
    .from('issues')
    .select(ISSUE_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getUserIssues(userId) {
  const { data, error } = await supabase
    .from('issues')
    .select(ISSUE_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function countUserIssues(userId) {
  const { count, error } = await supabase
    .from('issues')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  if (error) throw error;
  return count || 0;
}

export async function getMapIssues({ category, status } = {}) {
  let query = supabase
    .from('issues')
    .select('id, report_code, title, address, category, status, priority, latitude, longitude, vote_count, image_url, resolved_image_url, created_at, is_demo')
    .order('created_at', { ascending: false })
    .limit(1000);
  if (category) query = query.eq('category', category);
  if (status) query = query.eq('status', status);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// Candidate reports for duplicate detection (same category, still open or recent).
export async function getDuplicateCandidates(category) {
  const { data, error } = await supabase
    .from('issues')
    .select('id, report_code, title, address, category, status, latitude, longitude, created_at')
    .eq('category', category)
    .neq('status', 'rejected')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data || [];
}

export async function getIssueStats() {
  const { data, error } = await supabase.rpc('get_issue_stats');
  if (error) throw error;
  return data;
}

export async function createIssue(values) {
  const { data, error } = await supabase
    .from('issues')
    .insert({
      user_id: values.userId,
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      address: values.address.trim(),
      latitude: Number(values.latitude),
      longitude: Number(values.longitude),
      priority: values.priority,
      image_url: values.imageUrl || null,
      // status is NOT sent: the database default sets it to "pending"
    })
    .select('id, report_code')
    .single();
  if (error) throw error;
  return data;
}

export async function updateIssue(id, values) {
  const { data, error } = await supabase
    .from('issues')
    .update({
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      address: values.address.trim(),
      latitude: Number(values.latitude),
      longitude: Number(values.longitude),
      priority: values.priority,
      image_url: values.imageUrl || null,
    })
    .eq('id', id)
    .select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('errors.cannotEdit');
  }
  return data[0];
}

export async function deleteIssue(id) {
  const { data, error } = await supabase.from('issues').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('errors.cannotDelete');
  }
}

// ---------- Status history ----------
export async function getIssueUpdates(issueId) {
  const { data, error } = await supabase
    .from('issue_updates')
    .select('*, admin:profiles!issue_updates_admin_id_fkey(full_name)')
    .eq('issue_id', issueId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

// Server-side function verifies admin rights, updates the report (and its
// optional "after" photo) and writes the history record in one transaction.
export async function adminUpdateStatus(issueId, newStatus, note, resolvedImageUrl) {
  const { data, error } = await supabase.rpc('admin_update_issue_status', {
    p_issue_id: issueId,
    p_new_status: newStatus,
    p_note: note || null,
    p_resolved_image_url: resolvedImageUrl || null,
  });
  if (error) throw error;
  return data;
}

// ---------- Votes ----------
export async function hasUserVoted(issueId, userId) {
  const { data, error } = await supabase
    .from('issue_votes')
    .select('id')
    .eq('issue_id', issueId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function getVoteCount(issueId) {
  const { count, error } = await supabase
    .from('issue_votes')
    .select('id', { count: 'exact', head: true })
    .eq('issue_id', issueId);
  if (error) throw error;
  return count || 0;
}

export async function addVote(issueId, userId) {
  const { error } = await supabase.from('issue_votes').insert({ issue_id: issueId, user_id: userId });
  if (error && error.code !== '23505') throw error; // 23505 = already voted
}

export async function removeVote(issueId, userId) {
  const { error } = await supabase
    .from('issue_votes')
    .delete()
    .eq('issue_id', issueId)
    .eq('user_id', userId);
  if (error) throw error;
}

// ---------- Trends ----------
// Real week-over-week history: reports created and reports resolved in the
// last 7 days compared with the 7 days before. Returns null for a metric whose
// column is not available, so the UI simply hides that trend.
async function countBetween(column, from, to) {
  let query = supabase.from('issues').select('id', { count: 'exact', head: true }).gte(column, from);
  if (to) query = query.lt(column, to);
  const { count, error } = await query;
  if (error) throw error;
  return count || 0;
}

export async function getWeeklyTrends() {
  const week = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const lastWeek = new Date(now - week).toISOString();
  const weekBefore = new Date(now - 2 * week).toISOString();
  const pair = async (column) => {
    try {
      const [current, previous] = await Promise.all([
        countBetween(column, lastWeek), countBetween(column, weekBefore, lastWeek),
      ]);
      return { current, previous };
    } catch {
      return null;
    }
  };
  const [created, resolved] = await Promise.all([pair('created_at'), pair('resolved_at')]);
  return { created, resolved };
}

// Latest status changes and notes across all reports (admin activity feed).
export async function getRecentActivity(limit = 8) {
  const { data, error } = await supabase
    .from('issue_updates')
    .select('id, old_status, new_status, note, created_at, admin:profiles!issue_updates_admin_id_fkey(full_name), issue:issues!issue_updates_issue_id_fkey(id, report_code, title)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}
