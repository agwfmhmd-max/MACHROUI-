-- Presentation belongs to a project, independent of collection status and answer history.
create table public.machroui_designs(
 pid text primary key references public.machroui_projects(id) on delete cascade,
 appearance jsonb not null check(jsonb_typeof(appearance)='object' and octet_length(appearance::text)<32000),
 rev int not null default 1 check(rev>0)
);
alter table public.machroui_designs enable row level security;
revoke all on public.machroui_designs from public,anon,authenticated;
grant select,insert(pid,appearance),update(appearance,rev) on public.machroui_designs to authenticated;
create policy design_owner on public.machroui_designs for all to authenticated
 using (public.payg_is_admin() and pid in (select id from public.machroui_projects where owner_id=auth.uid() and expires_at is null))
 with check (public.payg_is_admin() and pid in (select id from public.machroui_projects where owner_id=auth.uid() and expires_at is null));

create or replace function public.machroui_field_public(handle text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('spec',e.spec,'edition',e.edition,'code',f.code,
   'once',f.single_reply,'email',f.email_required,'minutes',f.estimated_minutes,
   'editable',coalesce(f.edit_allowed,f.single_reply) and (f.edit_until is null or f.edit_until>statement_timestamp()),
   'until',f.edit_until,'appearance',d.appearance)
 from public.machroui_fields f join public.machroui_editions e using(pid,edition)
 join public.machroui_projects p on p.id=f.pid
 left join public.machroui_designs d on d.pid=f.pid
 where f.slug=handle and f.enabled and p.expires_at is null
$$;
