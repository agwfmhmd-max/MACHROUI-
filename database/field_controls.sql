-- Add controls without replacing a survey edition, answers or existing links.
alter table public.machroui_fields add column single_reply boolean not null default false,
  add column email_required boolean not null default false;
grant update(single_reply,email_required) on public.machroui_fields to authenticated;
create policy field_settings_owner on public.machroui_fields for update to authenticated
 using (public.payg_is_admin() and pid in (select id from public.machroui_projects where owner_id=auth.uid() and expires_at is null))
 with check (public.payg_is_admin() and pid in (select id from public.machroui_projects where owner_id=auth.uid() and expires_at is null));

create table public.machroui_reports(
 pid text primary key references public.machroui_projects(id) on delete cascade,
 options jsonb not null check (jsonb_typeof(options)='object' and octet_length(options::text)<5000)
);
alter table public.machroui_reports enable row level security;
revoke all on public.machroui_reports from public,anon,authenticated;
grant select,insert,update(options) on public.machroui_reports to authenticated;
create policy reports_project on public.machroui_reports for select to authenticated using
 (pid in (select id from public.machroui_projects where expires_at is null));
create policy reports_owner on public.machroui_reports for all to authenticated
 using (public.payg_is_admin() and pid in (select id from public.machroui_projects where owner_id=auth.uid() and expires_at is null))
 with check (public.payg_is_admin() and pid in (select id from public.machroui_projects where owner_id=auth.uid() and expires_at is null));

-- Members can read anonymous answers only. No timestamp is inferred for existing returns.
create table public.machroui_return_info(
 pid text not null, edition int not null, seq int not null,
 submitted_at timestamptz not null default clock_timestamp(),
 contact jsonb, respondent text, primary key(pid,edition,seq),
 foreign key(pid,edition,seq) references public.machroui_returns(pid,edition,seq) on delete cascade,
 unique (pid,respondent)
);
alter table public.machroui_return_info enable row level security;
revoke all on public.machroui_return_info from public,anon,authenticated;
grant select(pid,edition,seq,submitted_at,contact) on public.machroui_return_info to authenticated;
create policy return_info_owner on public.machroui_return_info for select to authenticated
 using (public.payg_is_admin() and pid in (select id from public.machroui_projects where owner_id=auth.uid() and expires_at is null));
create or replace function public.machroui_field_public(handle text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('spec',e.spec,'edition',e.edition,'code',f.code,'once',f.single_reply,'email',f.email_required)
 from public.machroui_fields f join public.machroui_editions e using(pid,edition)
 join public.machroui_projects p on p.id=f.pid where f.slug=handle and f.enabled and p.expires_at is null
$$;

create function public.machroui_field_submit(handle text,version_no int,token uuid,signature text,sealed jsonb,contact_box jsonb,person text)
returns text language plpgsql security definer set search_path='' as $$
declare f public.machroui_fields; n int;
begin
 select s.* into f from public.machroui_fields s join public.machroui_projects p on p.id=s.pid
 where s.slug=handle and s.enabled and p.expires_at is null and s.edition=version_no for update of s;
 if not found or token is null or sealed is null or octet_length(sealed::text)>150000 then return 'stale'; end if;
 if not exists(select 1 from public.machroui_editions where pid=f.pid and edition=version_no and proof=signature) then return 'stale'; end if;
 if exists(select 1 from public.machroui_returns where pid=f.pid and nonce=token) then return 'ok'; end if;
 if f.total>=1000000 or f.email_required<>(contact_box is not null) or f.single_reply<>(person is not null)
   or octet_length(contact_box::text)>4096 or person !~ '^[a-f0-9]{64}$' then return 'stale'; end if;
 if f.single_reply and exists(select 1 from public.machroui_return_info where pid=f.pid and respondent=person) then return 'duplicate'; end if;
 update public.machroui_editions set replies=replies+1 where pid=f.pid and edition=version_no returning replies into n;
 insert into public.machroui_returns(pid,edition,seq,nonce,box) values(f.pid,version_no,n,token,sealed);
 insert into public.machroui_return_info(pid,edition,seq,contact,respondent) values(f.pid,version_no,n,contact_box,person);
 update public.machroui_fields set total=total+1 where pid=f.pid;
 return 'ok';
end $$;
revoke all on function public.machroui_field_submit(text,int,uuid,text,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.machroui_field_submit(text,int,uuid,text,jsonb,jsonb,text) to anon;
-- Keep the earlier entry point during rollout, subject to the same controls.
create or replace function public.machroui_field_send(handle text,version_no int,token uuid,signature text,sealed jsonb)
returns boolean language sql security definer set search_path='' as $$
 select public.machroui_field_submit(handle,version_no,token,signature,sealed,null,null)='ok'
$$;
