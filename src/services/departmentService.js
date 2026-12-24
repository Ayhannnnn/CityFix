import { supabase } from '../lib/supabase';

const DEPARTMENT_COLUMNS = 'id, code, name, description, contact_email, response_hours, resolution_hours, is_demo, is_active, created_at';

export async function getDepartments({ activeOnly = false } = {}) {
  let query = supabase.from('departments').select(DEPARTMENT_COLUMNS).order('name');
  if (activeOnly) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function getCategoryRouting() {
  const { data, error } = await supabase.from('department_categories').select('category, department_id');
  if (error) throw error;
  return data || [];
}

export async function getDepartmentStats() {
  const { data, error } = await supabase.rpc('get_department_stats');
  if (error) throw error;
  return data || [];
}

// Departments the given user is an operator of (RLS: own rows; admins: all).
export async function getMyDepartments(userId) {
  const { data, error } = await supabase
    .from('department_members')
    .select('department:departments!department_members_department_id_fkey(id, code, name, is_demo, response_hours, resolution_hours)')
    .eq('user_id', userId);
  if (error) throw error;
  return (data || []).map((row) => row.department).filter(Boolean);
}

// ---- Admin management (RLS + RPCs verify admin rights) ----
export async function saveDepartment(department) {
  const payload = {
    code: department.code.trim().toLowerCase(),
    name: department.name.trim(),
    description: department.description?.trim() || null,
    contact_email: department.contact_email?.trim() || null,
    response_hours: Number(department.response_hours),
    resolution_hours: Number(department.resolution_hours),
    is_demo: Boolean(department.is_demo),
    is_active: Boolean(department.is_active),
  };
  const query = department.id
    ? supabase.from('departments').update(payload).eq('id', department.id)
    : supabase.from('departments').insert(payload);
  const { data, error } = await query.select(DEPARTMENT_COLUMNS).single();
  if (error) throw error;
  return data;
}

export async function deleteDepartment(id) {
  const { data, error } = await supabase.from('departments').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('errors.permission');
}

export async function setCategoryDepartment(category, departmentId) {
  const { error } = departmentId
    ? await supabase.from('department_categories').upsert({ category, department_id: departmentId })
    : await supabase.from('department_categories').delete().eq('category', category);
  if (error) throw error;
}

export async function getDepartmentMembers(departmentId) {
  const { data, error } = await supabase
    .from('department_members')
    .select('user_id, created_at, member:profiles!department_members_user_id_fkey(full_name)')
    .eq('department_id', departmentId)
    .order('created_at');
  if (error) throw error;
  return data || [];
}

export async function addDepartmentMember(departmentId, email) {
  const { error } = await supabase.rpc('admin_add_department_member', {
    p_department_id: departmentId,
    p_email: email.trim(),
  });
  if (error) throw error;
}

export async function removeDepartmentMember(departmentId, userId) {
  const { data, error } = await supabase
    .from('department_members')
    .delete()
    .eq('department_id', departmentId)
    .eq('user_id', userId)
    .select('user_id');
  if (error) throw error;
  if (!data?.length) throw new Error('errors.permission');
}

// Integration endpoints (admin-only table). Used to show connection status.
export async function getIntegrationEndpoints() {
  const { data, error } = await supabase
    .from('integration_endpoints')
    .select('id, department_id, name, provider, is_enabled, partnership_verified');
  if (error) throw error;
  return data || [];
}

// ---- Assignments ----
export async function assignDepartment(issueId, departmentId, note) {
  const { data, error } = await supabase.rpc('admin_assign_department', {
    p_issue_id: issueId,
    p_department_id: departmentId || null,
    p_note: note || null,
  });
  if (error) throw error;
  return data;
}

export async function getAssignmentHistory(issueId) {
  const { data, error } = await supabase
    .from('issue_assignments')
    .select('id, note, created_at, department:departments!issue_assignments_department_id_fkey(name, is_demo), previous:departments!issue_assignments_previous_department_id_fkey(name)')
    .eq('issue_id', issueId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}
