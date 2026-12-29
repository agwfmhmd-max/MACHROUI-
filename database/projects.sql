-- One encrypted record per project. No clear text titles, responses, API keys or role claims.
create table public.machroui_projects (
  id text primary key check (id ~ '^[a-zA-Z0-9-]{5,80}$'),
  owner_id uuid not null default auth.uid(),
  kind text not null check (kind in ('takaful','mobile','custom','solar')),
  rev integer not null check (rev > 0),
  payload jsonb,
  expires_at timestamptz,
  check (payload is not null or expires_at is not null),
  check (payload is null or (payload->>'format' = 'machroui/1' and payload ?& array['data','generation','iv','tag']))
);
create table public.machroui_assignments (
  member text primary key references public.payg_supervisors(email),
  project_id text not null references public.machroui_projects(id)
);
create index machroui_project_members on public.machroui_assignments(project_id);
alter table public.machroui_projects enable row level security;
alter table public.machroui_assignments enable row level security;
revoke all on public.machroui_projects, public.machroui_assignments from anon, authenticated, public;
grant select,insert,update(rev,payload,expires_at) on public.machroui_projects to authenticated;
grant select,insert,update,delete on public.machroui_assignments to authenticated;
create policy manage_assignments on public.machroui_assignments for all to authenticated
 using ((select public.payg_is_admin())) with check ((select public.payg_is_admin()));
create policy own_assignment on public.machroui_assignments for select to authenticated
 using ((select public.payg_is_supervisor()) and member = lower((select auth.jwt())->>'email'));
create policy manage_projects on public.machroui_projects for all to authenticated
 using ((select public.payg_is_admin()) and owner_id=(select auth.uid()))
 with check ((select public.payg_is_admin()) and owner_id=(select auth.uid()));
create policy read_assigned on public.machroui_projects for select to authenticated
 using (expires_at is null and id in (select project_id from public.machroui_assignments where member=lower((select auth.jwt())->>'email')));
create policy edit_assigned on public.machroui_projects for update to authenticated
 using (expires_at is null and id in (select project_id from public.machroui_assignments where member=lower((select auth.jwt())->>'email')))
 with check (expires_at is null and id in (select project_id from public.machroui_assignments where member=lower((select auth.jwt())->>'email')));

-- Preserve existing grants and Solar policies. Restrict access further for this application only.
create policy machroui_scope on public.payg_hypotheses as restrictive for all to authenticated
 using (
   case when project_key like 'machroui:studies:v1:%' then
     (select public.payg_is_admin()) and project_key = 'machroui:studies:v1:'||(select auth.uid())::text
   when project_key='solar-payg-mauritanie-2027' then (select public.payg_is_admin()) or exists
     (select 1 from public.machroui_projects p where p.kind='solar' and p.expires_at is null)
   else true end
 ) with check (
   case when project_key like 'machroui:studies:v1:%' then
     (select public.payg_is_admin()) and project_key = 'machroui:studies:v1:'||(select auth.uid())::text
     and not exists (select 1 from public.machroui_projects)
   when project_key='solar-payg-mauritanie-2027' then (select public.payg_is_admin()) or exists
     (select 1 from public.machroui_projects p where p.kind='solar' and p.expires_at is null)
   else true end
 );

create function public.machroui_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='INSERT' then
   if new.expires_at is not null or new.payload is null then raise exception 'invalid project'; end if;
 elsif new.expires_at is distinct from old.expires_at then
   if not public.payg_is_admin() or new.payload is distinct from old.payload or new.rev<>old.rev then
     raise exception 'forbidden';
   end if;
   if old.expires_at is null then
     new.expires_at := now() + interval '1 month';
     delete from public.machroui_assignments where project_id=old.id;
   elsif old.expires_at<=now() or new.expires_at is not null then raise exception 'expired';
   end if;
 elsif old.expires_at is not null then
   -- Only the scheduled maintenance role may erase expired ciphertext.
   if current_user <> 'postgres' or old.expires_at>now() or new.payload is not null then raise exception 'in trash'; end if;
 elsif new.rev<>old.rev+1 or new.payload is null then raise exception 'bad revision';
 end if;
 return new;
end $$;
create trigger guard_studies before insert or update on public.machroui_projects
 for each row execute function public.machroui_guard();

-- Serialize assignment with moves to trash, including requests from another tab.
create function public.machroui_assign_active() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform id from public.machroui_projects where id=new.project_id and expires_at is null for update;
 if not found then raise sqlstate 'PT409' using message='project unavailable'; end if;
 return new;
end $$;
revoke execute on function public.machroui_assign_active() from public,anon;
create trigger require_active before insert or update on public.machroui_assignments
 for each row execute function public.machroui_assign_active();

-- Atomic optimistic updates. A single stale row rolls back the entire batch.
create function public.machroui_save(batch jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare r record;
begin
 if jsonb_array_length(batch) not between 1 and 500 then raise exception 'batch'; end if;
 for r in select * from jsonb_to_recordset(batch) as x(id text,kind text,prior integer,rev integer,payload jsonb) order by id loop
   if r.prior=0 then
     insert into public.machroui_projects(id,kind,rev,payload) values(r.id,r.kind,r.rev,r.payload);
   else
     update public.machroui_projects set rev=r.rev,payload=r.payload
     where id=r.id and kind=r.kind and rev=r.prior and expires_at is null;
     if not found then raise sqlstate 'PT409' using message='conflict'; end if;
   end if;
 end loop;
end $$;
revoke execute on function public.machroui_save(jsonb), public.machroui_guard() from public,anon;
grant execute on function public.machroui_save(jsonb) to authenticated;

-- Keep only the ID and anti-replay metadata after the calendar month.
-- CRON
create extension if not exists pg_cron;
select cron.schedule('machroui-expire-projects','*/5 * * * *',
 $$update public.machroui_projects set payload=null where expires_at<=now() and payload is not null$$);
