-- This optional display setting belongs to the project, independently of question editions.
alter table public.machroui_fields
  add column estimated_minutes smallint check (estimated_minutes > 0);
-- Existing field_settings_owner RLS limits updates to the main administrator owning this project.
grant update(estimated_minutes) on public.machroui_fields to authenticated;

-- Preserve the existing signature, grants, enabled/expiry checks and response controls.
create or replace function public.machroui_field_public(handle text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('spec',e.spec,'edition',e.edition,'code',f.code,
   'once',f.single_reply,'email',f.email_required,'minutes',f.estimated_minutes)
 from public.machroui_fields f join public.machroui_editions e using(pid,edition)
 join public.machroui_projects p on p.id=f.pid
 where f.slug=handle and f.enabled and p.expires_at is null
$$;
