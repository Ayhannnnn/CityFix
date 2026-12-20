-- =====================================================================
-- CityFix - seed_departments.sql  (DEMO DATA)
-- FICTIONAL demo departments for presentations.
--
-- * These departments do NOT represent any real government institution.
--   CityFix has no official partnership with any public authority.
-- * Every row has is_demo = true and the UI labels it "Demo".
-- * No integration endpoints are created: nothing is sent anywhere.
-- * Demo reports (is_demo = true) are assigned so dashboards have data.
--
-- Run AFTER migrations 001-009 and AFTER seed.sql. Safe to re-run.
-- =====================================================================

insert into public.departments (code, name, description, response_hours, resolution_hours, is_demo)
values
  ('demo-roads',      'Roads & Pavement Unit (Demo)',
   'Fictional demo department for presentations. Not affiliated with any government institution.', 48, 240, true),
  ('demo-lighting',   'Street Lighting Unit (Demo)',
   'Fictional demo department for presentations. Not affiliated with any government institution.', 24, 120, true),
  ('demo-sanitation', 'Sanitation Unit (Demo)',
   'Fictional demo department for presentations. Not affiliated with any government institution.', 24, 72, true),
  ('demo-water',      'Water Network Unit (Demo)',
   'Fictional demo department for presentations. Not affiliated with any government institution.', 12, 96, true),
  ('demo-traffic',    'Traffic Management Unit (Demo)',
   'Fictional demo department for presentations. Not affiliated with any government institution.', 12, 72, true),
  ('demo-general',    'General Maintenance Unit (Demo)',
   'Fictional demo department for presentations. Not affiliated with any government institution.', 72, 336, true)
on conflict (code) do update
  set name             = excluded.name,
      description      = excluded.description,
      response_hours   = excluded.response_hours,
      resolution_hours = excluded.resolution_hours,
      is_demo          = true;

-- Category routing
insert into public.department_categories (category, department_id)
select m.category, d.id
from (values
  ('pothole',        'demo-roads'),
  ('sidewalk',       'demo-roads'),
  ('streetlight',    'demo-lighting'),
  ('garbage',        'demo-sanitation'),
  ('water_leak',     'demo-water'),
  ('traffic_signal', 'demo-traffic'),
  ('other',          'demo-general')
) as m(category, code)
join public.departments d on d.code = m.code
on conflict (category) do update set department_id = excluded.department_id;

-- Assign the demo reports (only is_demo reports are touched).
-- Deadlines start 6 hours after the report was created, so older demo
-- reports show up as overdue - useful for demonstrating the indicators.
delete from public.issue_assignments
where issue_id in (select id from public.issues where is_demo);

update public.issues i
set department_id     = dc.department_id,
    assigned_at       = i.created_at + interval '6 hours',
    response_due_at   = i.created_at + interval '6 hours' + make_interval(hours => d.response_hours),
    resolution_due_at = i.created_at + interval '6 hours' + make_interval(hours => d.resolution_hours),
    first_response_at = (select min(u.created_at) from public.issue_updates u
                         where u.issue_id = i.id and u.old_status = 'pending' and u.new_status <> 'pending'),
    resolved_at       = case when i.status = 'resolved'
                             then (select max(u.created_at) from public.issue_updates u
                                   where u.issue_id = i.id and u.new_status = 'resolved') end
from public.department_categories dc
join public.departments d on d.id = dc.department_id
where i.is_demo and dc.category = i.category;

insert into public.issue_assignments (issue_id, department_id, previous_department_id, assigned_by, note, created_at)
select i.id, i.department_id, null, null, 'Demo assignment (fictional department).', i.assigned_at
from public.issues i
where i.is_demo and i.department_id is not null;
