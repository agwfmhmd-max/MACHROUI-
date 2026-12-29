-- Anonymous respondents have no table grants. Only the approved public snapshot is served.
create table public.machroui_forms(
 project_id text primary key references public.machroui_projects(id) on delete cascade,
 code uuid not null unique, spec jsonb not null, enabled boolean not null default true,
 proof text not null check(length(proof)=64), total integer not null default 0
);
create table public.machroui_ballots(
 project_id text not null references public.machroui_forms(project_id) on delete cascade,
 ordinal integer not null, nonce uuid not null, box jsonb not null,
 primary key(project_id,ordinal),unique(project_id,nonce)
);
alter table public.machroui_forms enable row level security;
alter table public.machroui_ballots enable row level security;
revoke all on public.machroui_forms, public.machroui_ballots from public,anon,authenticated;
grant select(project_id,code,enabled,total) on public.machroui_forms to authenticated;
grant select on public.machroui_ballots to authenticated;
create policy form_scope on public.machroui_forms for select to authenticated using
 (project_id in (select id from public.machroui_projects where expires_at is null));
create policy ballot_scope on public.machroui_ballots for select to authenticated using
 (project_id in (select id from public.machroui_projects where expires_at is null));

create function public.machroui_publish(pid text, version_no integer, active boolean,
 link uuid default null, snapshot jsonb default null, signature text default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.machroui_projects where id=pid and owner_id=auth.uid() and public.payg_is_admin()
   and expires_at is null and rev=version_no for update;
 if not found then raise sqlstate 'PT409' using message='unavailable'; end if;
 if link is null then
  update public.machroui_forms set enabled=active where project_id=pid;
  if not found then raise sqlstate 'PT409' using message='unpublished'; end if;
 else
  if not coalesce(jsonb_array_length(snapshot->'questions') between 1 and 60,false) then raise exception 'questions'; end if;
  insert into public.machroui_forms(project_id,code,spec,proof) values(pid,link,snapshot,signature);
 end if;
end $$;

create function public.machroui_survey(link uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select f.spec from public.machroui_forms f join public.machroui_projects p on p.id=f.project_id
 where f.code=link and f.enabled and p.expires_at is null
$$;

create function public.machroui_submit(link uuid, token uuid, signature text, sealed jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare f public.machroui_forms;
begin
 select s.* into f from public.machroui_forms s join public.machroui_projects p on p.id=s.project_id
  where s.code=link and s.enabled and s.proof=signature and p.expires_at is null for update of s;
 if not found or token is null or sealed is null or octet_length(sealed::text)>150000 then return false; end if;
 if exists(select 1 from public.machroui_ballots where project_id=f.project_id and nonce=token) then return true; end if;
 if f.total>=1000000 then return false; end if;
 insert into public.machroui_ballots(project_id,ordinal,nonce,box) values(f.project_id,f.total+1,token,sealed);
 update public.machroui_forms set total=total+1 where project_id=f.project_id;
 return true;
end $$;

create function public.machroui_archive_form() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.payload is null then delete from public.machroui_forms where project_id=new.id;
 elsif new.expires_at is not null then update public.machroui_forms set enabled=false where project_id=new.id;
 end if;
 return new;
end $$;
create trigger archive_form after update on public.machroui_projects for each row when(new.expires_at is not null)
 execute function public.machroui_archive_form();
revoke all on function public.machroui_publish(text,integer,boolean,uuid,jsonb,text),
 public.machroui_survey(uuid),public.machroui_submit(uuid,uuid,text,jsonb),public.machroui_archive_form() from public,anon,authenticated;
grant execute on function public.machroui_publish(text,integer,boolean,uuid,jsonb,text) to authenticated;
grant execute on function public.machroui_survey(uuid),public.machroui_submit(uuid,uuid,text,jsonb) to anon;
