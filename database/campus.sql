-- Independent, time-limited tools. The existing jury and presentation policies stay intact.
create table public.machroui_access (
 feature text primary key check(feature in ('oral','speech','gaps','group','audit','market','monte','optim','coach','progress','bank','readiness','archive','usage')),
 audience text not null check(audience in ('none','all','projects','members')),
 targets text[] not null default '{}' check(cardinality(targets)<=1000),
 starts timestamptz, ends timestamptz, check(ends>starts)
);
create table public.machroui_archive (
 seq bigint generated always as identity primary key, pid text not null, created timestamptz not null default now(),
 source text not null, revision integer, snapshot jsonb not null
);
create index machroui_archive_rev on public.machroui_archive(pid,seq desc);
create table public.machroui_practice (
 participant uuid not null default auth.uid(), pid text not null, created timestamptz not null default now(),
 topic text not null check(topic in ('finance','bank','investor','marketing','insurance','oral','speech','group','coach')),
 mark real not null check(mark between 0 and 20), seconds integer not null check(seconds between 0 and 14400),
 primary key(participant,pid,created,topic)
);
create table public.machroui_budget (
 scope text not null check(scope in ('global','member','project','rate')), target text not null,
 ceiling integer check(ceiling between 0 and 1000000), usd numeric(12,6) check(usd>=0),
 primary key(scope,target)
);
create table public.machroui_usage (
 day date not null, account text not null, pid text not null, category text not null, calls int not null,
 estimate numeric(15,6) not null, unpriced int not null, primary key(day,account,pid,category)
);
alter table public.machroui_access enable row level security;
alter table public.machroui_archive enable row level security;
alter table public.machroui_practice enable row level security;
alter table public.machroui_budget enable row level security;
alter table public.machroui_usage enable row level security;
revoke all on public.machroui_access,public.machroui_archive,public.machroui_practice,public.machroui_budget,public.machroui_usage from public,anon,authenticated;
grant select,insert,update on public.machroui_access,public.machroui_budget to authenticated;
grant select on public.machroui_archive,public.machroui_usage to authenticated;
grant select,insert(pid,topic,mark,seconds) on public.machroui_practice to authenticated;
create policy access_owner on public.machroui_access for all to authenticated using ((select public.payg_is_admin())) with check ((select public.payg_is_admin()));
create policy budget_owner on public.machroui_budget for all to authenticated using ((select public.payg_is_admin())) with check ((select public.payg_is_admin()));

-- Read just the enabled names for the caller's current project. Never expose the roster.
create function public.machroui_available(project text default null) returns text[]
 language sql stable security definer set search_path='' as $$
 select coalesce(array_agg(distinct a.feature),'{}'::text[]) from public.machroui_access a
 where public.payg_is_supervisor() and (a.starts is null or now()>=a.starts) and (a.ends is null or now()<a.ends)
 and exists(select 1 from public.machroui_assignments m join public.machroui_projects p on p.id=m.project_id
 where m.member=lower(auth.jwt()->>'email') and p.expires_at is null and (project is null or project=m.project_id)
 and (a.audience='all' or (a.audience='members' and m.member=any(a.targets)) or (a.audience='projects' and m.project_id=any(a.targets)))) $$;
revoke all on function public.machroui_available(text) from public,anon;
grant execute on function public.machroui_available(text) to authenticated;
create policy archive_view on public.machroui_archive for select to authenticated using (
 exists(select from public.machroui_projects p where p.id=pid and p.expires_at is null) and
 ((select public.payg_is_admin()) or 'archive'=any(public.machroui_available(pid))));
create policy training_owner on public.machroui_practice for select to authenticated using (
 participant=(select auth.uid()) and ((select public.payg_is_admin()) or 'progress'=any(public.machroui_available(pid))));
create policy training_save on public.machroui_practice for insert to authenticated with check (
 participant=(select auth.uid()) and exists(select from public.machroui_projects p where p.id=pid and p.expires_at is null)
 and ((select public.payg_is_admin()) or 'progress'=any(public.machroui_available(pid))));
create policy usage_read on public.machroui_usage for select to authenticated using (
 (select public.payg_is_admin()) or (account=lower((select auth.jwt())->>'email') and 'usage'=any(public.machroui_available(pid))));

-- Snapshot encrypted study rows as-is. For the separate solar model only capture its own assumptions.
create function machroui_private.archive_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='machroui_projects' then
  if old.payload is not null and old.expires_at is null and (new.payload is distinct from old.payload or new.expires_at is not null) then
   insert into public.machroui_archive(pid,source,revision,snapshot) values(old.id,'study',old.rev,old.payload);
  elsif new.payload is null then
   delete from public.machroui_archive where pid=old.id;
  end if;
 elsif old.project_key='solar-payg-mauritanie-2027' and old.state is not null and (old.state is distinct from new.state or old.profiles is distinct from new.profiles) then
  insert into public.machroui_archive(pid,source,snapshot)
  select p.id,'solar',jsonb_build_object('state',old.state,'profiles',old.profiles)
  from public.machroui_projects p where p.kind='solar' and p.expires_at is null order by p.id limit 1;
 end if;
 return null;
end $$;
revoke all on function machroui_private.archive_change() from public,anon,authenticated;
create trigger machroui_backup_change after update of payload,expires_at on public.machroui_projects
for each row execute function machroui_private.archive_change();
create trigger machroui_backup_solar after update of state,profiles on public.payg_hypotheses
for each row execute function machroui_private.archive_change();

-- Request estimates, no prompts or media. A null rate means unpriced, never a free request.
create function public.machroui_charge(project text, operation text) returns boolean
language plpgsql security definer set search_path='' as $$
declare who text:=lower(auth.jwt()->>'email'); d date:=(now() at time zone 'UTC')::date;
 price numeric; rule record; n bigint; dollars numeric; unknowns bigint;
begin
 if who is null or not coalesce(public.payg_is_supervisor() or public.payg_is_admin(),false)
 or operation is null or operation not in ('text','speak','transcribe','design','sources')
 or project is null or (project<>'-' and not exists(
 select from public.machroui_projects p where p.id=project and p.expires_at is null
 and (public.payg_is_admin() or exists(select from public.machroui_assignments a where a.member=who and a.project_id=p.id))))
 or (project='-' and not coalesce(public.payg_is_admin(),false)) then return false; end if;
 perform pg_advisory_xact_lock(50110,51);
 select usd into price from public.machroui_budget where scope='rate' and target=operation;
 for rule in select * from public.machroui_budget b where (scope='global' or (scope='project' and target=project) or (scope='member' and target=who)) and (ceiling is not null or usd is not null) loop
  select coalesce(sum(calls),0),coalesce(sum(estimate),0),coalesce(sum(unpriced),0) into n,dollars,unknowns from public.machroui_usage
  where day=d and (rule.scope='global' or (rule.scope='member' and account=who) or (rule.scope='project' and pid=project));
  if n>=rule.ceiling or (rule.usd is not null and (price is null or unknowns>0 or dollars+price>rule.usd)) then return false; end if;
 end loop;
 insert into public.machroui_usage as u(day,account,pid,category,calls,estimate,unpriced)
 values(d,who,project,operation,1,coalesce(price,0),(price is null)::int)
 on conflict(day,account,pid,category) do update set calls=u.calls+1,estimate=u.estimate+excluded.estimate,unpriced=u.unpriced+excluded.unpriced;
 return true;
end $$;
revoke all on function public.machroui_charge(text,text) from public,anon;
grant execute on function public.machroui_charge(text,text) to authenticated;
