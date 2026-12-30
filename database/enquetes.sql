-- Separate versioned field questionnaires from the existing hypothesis forms.
create table public.machroui_features(
 singleton boolean primary key default true check(singleton),
 assistant boolean not null default false
);
insert into public.machroui_features(singleton) values(true);
alter table public.machroui_features enable row level security;
revoke all on public.machroui_features from public, anon, authenticated;
grant select,update(assistant) on public.machroui_features to authenticated;
create policy feature_read on public.machroui_features for select to authenticated using (public.payg_is_supervisor() or public.payg_is_admin());
create policy feature_edit on public.machroui_features for update to authenticated using (public.payg_is_admin()) with check(public.payg_is_admin());

create table public.machroui_fields(
 pid text primary key references public.machroui_projects(id) on delete cascade,
 slug text unique not null check(slug ~ '^[a-z0-9][a-z0-9-]{1,79}$'),
 code uuid unique not null, enabled boolean not null default false,
 edition int not null, total int not null default 0
);
create table public.machroui_editions(
 pid text references public.machroui_fields(pid) on delete cascade,
 edition int not null, spec jsonb not null, proof text not null check(length(proof)=64),
 replies int not null default 0, created_at timestamptz not null default now(), primary key(pid,edition)
);
create table public.machroui_returns(
 pid text not null, edition int not null, seq int not null, nonce uuid not null, box jsonb not null,
 primary key(pid,edition,seq), unique(pid,nonce),
 foreign key(pid,edition) references public.machroui_editions(pid,edition) on delete cascade
);
alter table public.machroui_fields enable row level security;
alter table public.machroui_editions enable row level security;
alter table public.machroui_returns enable row level security;
revoke all on public.machroui_fields,public.machroui_editions,public.machroui_returns from public,anon,authenticated;
grant select on public.machroui_fields,public.machroui_returns to authenticated;
grant select(pid,edition,spec,replies,created_at) on public.machroui_editions to authenticated;
create policy field_read on public.machroui_fields for select to authenticated using(pid in(select id from public.machroui_projects where expires_at is null));
create policy edition_read on public.machroui_editions for select to authenticated using(pid in(select id from public.machroui_projects where expires_at is null));
create policy returns_read on public.machroui_returns for select to authenticated using(pid in(select id from public.machroui_projects where expires_at is null));

create function public.machroui_field_edit(project text, prior int, handle text, link uuid, snapshot jsonb, signature text, visibility boolean)
returns void language plpgsql security definer set search_path='' as $$
declare f public.machroui_fields; principal boolean;
begin
 select coalesce(public.payg_is_admin() and owner_id=auth.uid(),false) into principal
 from public.machroui_projects where id=project and expires_at is null for update;
 if not found or not (principal or (visibility is null and coalesce(public.payg_is_supervisor(),false) and exists(
   select 1 from public.machroui_assignments where member=lower(auth.jwt()->>'email') and project_id=project
 ))) then raise sqlstate 'PT403' using message='scope'; end if;
 select * into f from public.machroui_fields where pid=project for update;
 if prior is distinct from coalesce(f.edition,0) or (prior>0 and link is distinct from f.code)
 then raise sqlstate 'PT409' using message='revision'; end if;
 if snapshot is null then
   if not principal or visibility is null or prior=0 then raise sqlstate 'PT403' using message='permission'; end if;
   update public.machroui_fields set enabled=visibility where pid=project;
   return;
 end if;
 if octet_length(snapshot::text)>180000 or not coalesce(jsonb_array_length(snapshot->'questions') between 1 and 60,false)
 then raise sqlstate 'PT400' using message='size'; end if;
 if prior=0 then
   insert into public.machroui_fields(pid,slug,code,enabled,edition) values(project,handle,link,coalesce(visibility,false),1);
 else
   update public.machroui_fields set edition=prior+1,enabled=coalesce(visibility,enabled) where pid=project;
 end if;
 insert into public.machroui_editions(pid,edition,spec,proof) values(project,prior+1,snapshot,signature);
exception when unique_violation then raise sqlstate 'PT409' using message='conflict';
end $$;
create function public.machroui_field_public(handle text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('spec',e.spec,'edition',e.edition,'code',f.code)
 from public.machroui_fields f join public.machroui_editions e using(pid,edition)
 join public.machroui_projects p on p.id=f.pid
 where f.slug=handle and f.enabled and p.expires_at is null
$$;
create function public.machroui_field_send(handle text,version_no int,token uuid,signature text,sealed jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare f public.machroui_fields; n int;
begin
 select s.* into f from public.machroui_fields s join public.machroui_projects p on p.id=s.pid
 where s.slug=handle and s.enabled and p.expires_at is null and s.edition=version_no for update of s;
 if not found or token is null or sealed is null or octet_length(sealed::text)>150000 or f.total>=1000000 then return false; end if;
 if not exists(select 1 from public.machroui_editions where pid=f.pid and edition=version_no and proof=signature) then return false; end if;
 if exists(select 1 from public.machroui_returns where pid=f.pid and nonce=token) then return true; end if;
 update public.machroui_editions set replies=replies+1 where pid=f.pid and edition=version_no returning replies into n;
 insert into public.machroui_returns values(f.pid,version_no,n,token,sealed);
 update public.machroui_fields set total=total+1 where pid=f.pid;
 return true;
end $$;
create function public.machroui_field_archive() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.payload is null then delete from public.machroui_fields where pid=new.id;
 else update public.machroui_fields set enabled=false where pid=new.id; end if;
 return new;
end $$;
create trigger field_archive after update on public.machroui_projects for each row when(new.expires_at is not null) execute function public.machroui_field_archive();
revoke all on function public.machroui_field_edit(text,int,text,uuid,jsonb,text,boolean), public.machroui_field_public(text),
 public.machroui_field_send(text,int,uuid,text,jsonb),public.machroui_field_archive() from public,anon,authenticated;
grant execute on function public.machroui_field_edit(text,int,text,uuid,jsonb,text,boolean) to authenticated;
grant execute on function public.machroui_field_public(text),public.machroui_field_send(text,int,uuid,text,jsonb) to anon;
