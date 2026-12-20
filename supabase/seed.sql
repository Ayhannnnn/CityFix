-- =====================================================================
-- CityFix - seed.sql  (DEMO DATA)
-- Fictional sample reports in Baku, Azerbaijan, for presentations.
--
-- * Every row is flagged is_demo = true and the UI shows a "Demo" badge.
-- * No fake users or admin accounts are created: user_id is NULL
--   ("CityFix demo data") and history entries have admin_id NULL.
-- * Safe to re-run: existing demo rows are removed first.
-- Run AFTER the migrations, in the Supabase SQL Editor.
-- =====================================================================

delete from public.issues where is_demo = true;

with demo (title, description, category, address, lat, lng, priority, status, days_ago) as (
  values
  ('Deep pothole near Fountain Square',
   'A deep pothole roughly 60 cm wide has formed in the right lane. Cars swerve suddenly to avoid it, which is dangerous at night. [Demo data]',
   'pothole', 'Nizami Street, Sabail, Baku', 40.37165, 49.83720, 'high', 'in_progress', 12),

  ('Streetlights off along the avenue',
   'Four consecutive streetlights have been off for over a week, leaving the pedestrian crossing very dark after 19:00. [Demo data]',
   'streetlight', 'Heydar Aliyev Avenue, Narimanov, Baku', 40.40260, 49.87250, 'high', 'pending', 3),

  ('Illegal dumping behind residential block',
   'Construction waste and household garbage are being dumped behind the building. The pile keeps growing and attracts stray animals. [Demo data]',
   'garbage', 'Sharifzade Street, Yasamal, Baku', 40.38700, 49.81300, 'medium', 'pending', 5),

  ('Broken paving tiles on the Boulevard walkway',
   'Several paving tiles are loose and cracked near the walkway, creating a tripping hazard for pedestrians and people with strollers. [Demo data]',
   'sidewalk', 'Neftchilar Avenue, Seaside Boulevard, Baku', 40.36400, 49.84100, 'medium', 'resolved', 30),

  ('Water pipe leaking onto the road',
   'Clean water is continuously leaking from a crack in the pavement and flowing across the road. Water is being wasted and the asphalt is weakening. [Demo data]',
   'water_leak', 'Babek Avenue, Khatai, Baku', 40.38800, 49.94500, 'high', 'in_progress', 8),

  ('Traffic light stuck on red',
   'The traffic light at this junction stays red for all directions for several minutes, causing long queues and drivers running the light. [Demo data]',
   'traffic_signal', '28 May Street junction, Nasimi, Baku', 40.37970, 49.84860, 'high', 'resolved', 20),

  ('Potholes after heavy rain',
   'A series of small potholes appeared after the recent heavy rain. They are filled with water and hard to see while driving. [Demo data]',
   'pothole', 'Ataturk Avenue, Narimanov, Baku', 40.40650, 49.86900, 'medium', 'pending', 1),

  ('Overflowing garbage containers',
   'The garbage containers near the bus stop have not been emptied for days and waste is spilling onto the sidewalk. [Demo data]',
   'garbage', 'Bayil settlement, Sabail, Baku', 40.34200, 49.83500, 'low', 'rejected', 15),

  ('Flickering streetlight near school',
   'The streetlight next to the school entrance flickers constantly and turns off completely for long periods in the evening. [Demo data]',
   'streetlight', 'Ahmadli, Khatai, Baku', 40.38200, 49.95700, 'low', 'in_progress', 10),

  ('Fallen tree branch blocking the path',
   'A large tree branch fell during strong wind and is blocking half of the pedestrian path in the park. [Demo data]',
   'other', 'Binagadi district, Baku', 40.46000, 49.83000, 'medium', 'pending', 2)
),
inserted as (
  insert into public.issues
    (user_id, title, description, category, address, latitude, longitude,
     priority, status, is_demo, created_at, updated_at)
  select null, title, description, category, address, lat, lng,
         priority, status, true,
         now() - (days_ago || ' days')::interval,
         now() - (days_ago || ' days')::interval
  from demo
  returning id, status, created_at
)
-- Demo status history (admin_id NULL = no real admin account involved)
insert into public.issue_updates (issue_id, admin_id, old_status, new_status, note, created_at)
select id, null, 'pending',
       case when status = 'resolved' then 'in_progress' else status end,
       case status
         when 'in_progress' then 'Demo note: a maintenance crew has been assigned.'
         when 'resolved'    then 'Demo note: inspection completed, work scheduled.'
         when 'rejected'    then 'Demo note: duplicate of an existing municipal work order.'
       end,
       created_at + interval '1 day'
from inserted
where status <> 'pending';

-- Second history step for resolved demo issues
insert into public.issue_updates (issue_id, admin_id, old_status, new_status, note, created_at)
select id, null, 'in_progress', 'resolved',
       'Demo note: the issue has been fixed and verified.',
       created_at + interval '4 days'
from public.issues
where is_demo = true and status = 'resolved';
