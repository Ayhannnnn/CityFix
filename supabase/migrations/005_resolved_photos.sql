-- =====================================================================
-- CityFix - 005_resolved_photos.sql
-- "After" photos for resolved reports (before/after comparison).
-- Run after 001-004. Safe to re-run.
-- =====================================================================

-- The "after" photo of a fixed issue. Citizens have no INSERT/UPDATE
-- privilege on this column (see 003): only the admin RPC below writes it.
alter table public.issues add column if not exists resolved_image_url text;

-- History entries can carry the photo that was attached with them.
alter table public.issue_updates add column if not exists image_url text;

-- Refresh updated_at when the after photo changes too.
drop trigger if exists issues_set_updated_at on public.issues;
create trigger issues_set_updated_at
  before update of title, description, category, address, latitude, longitude,
                   image_url, priority, status, resolved_image_url
  on public.issues
  for each row execute function public.set_updated_at();

-- Replace the 3-argument version from 002 with a 4-argument version.
-- (Dropping first avoids two overloads, which the API could not tell apart.)
drop function if exists public.admin_update_issue_status(uuid, text, text);

create or replace function public.admin_update_issue_status(
  p_issue_id           uuid,
  p_new_status         text,
  p_note               text default null,
  p_resolved_image_url text default null
)
returns public.issue_updates
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_status text;
  v_note       text := nullif(trim(coalesce(p_note, '')), '');
  v_image      text := nullif(trim(coalesce(p_resolved_image_url, '')), '');
  v_row        public.issue_updates;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can change report status' using errcode = '42501';
  end if;

  if p_new_status not in ('pending', 'in_progress', 'resolved', 'rejected') then
    raise exception 'Invalid status: %', p_new_status using errcode = '22023';
  end if;

  if v_image is not null then
    if p_new_status <> 'resolved' then
      raise exception 'An after photo can only be added to resolved reports' using errcode = '22023';
    end if;
    if v_image !~ '^https?://' then
      raise exception 'Invalid image URL' using errcode = '22023';
    end if;
  end if;

  select status into v_old_status from public.issues where id = p_issue_id for update;
  if not found then
    raise exception 'Report not found' using errcode = 'P0002';
  end if;

  if v_old_status = p_new_status and v_note is null and v_image is null then
    raise exception 'Choose a different status or add a note' using errcode = '22023';
  end if;

  update public.issues
  set status             = p_new_status,
      resolved_image_url = coalesce(v_image, resolved_image_url)
  where id = p_issue_id
    and (status <> p_new_status or v_image is not null);

  insert into public.issue_updates (issue_id, admin_id, old_status, new_status, note, image_url)
  values (p_issue_id, auth.uid(), v_old_status, p_new_status, v_note, v_image)
  returning * into v_row;

  return v_row;
end;
$$;

revoke execute on function public.admin_update_issue_status(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_issue_status(uuid, text, text, text) to authenticated;

-- Make the API pick up the new function signature immediately.
notify pgrst, 'reload schema';
