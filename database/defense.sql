-- An empty set hides a tool. Rights belong to members, independently of their current project.
create table public.machroui_tools (
  feature text not null check (feature in ('jury','defense')),
  member text not null,
  primary key (feature,member)
);
alter table public.machroui_tools enable row level security;
revoke all on public.machroui_tools from public,anon,authenticated;
grant select,insert,delete on public.machroui_tools to authenticated;
create policy tools_owner on public.machroui_tools for all to authenticated
  using ((select public.payg_is_admin())) with check ((select public.payg_is_admin()));
create policy tools_personal on public.machroui_tools for select to authenticated
  using ((select public.payg_is_supervisor()) and member in ('*',lower((select auth.jwt())->>'email')));

create function public.machroui_set_tool(tool text, audience text[]) returns void
language plpgsql security invoker set search_path='' as $$
begin
  if not (select coalesce(public.payg_is_admin(),false)) then
    raise sqlstate 'PT403' using message='scope';
  end if;
  if tool is null or tool not in ('jury','defense') or audience is null or cardinality(audience)>1000 or
     ('*'=any(audience) and cardinality(audience)<>1) or
     exists(select 1 from unnest(audience) a where a is null or length(a)>320 or a='') then
    raise sqlstate 'PT400' using message='audience';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(4710,case when tool='jury' then 1 else 2 end);
  delete from public.machroui_tools where feature=tool;
  insert into public.machroui_tools(feature,member) select distinct tool,a from unnest(audience) a;
end $$;
revoke all on function public.machroui_set_tool(text,text[]) from public,anon;
grant execute on function public.machroui_set_tool(text,text[]) to authenticated;

-- Only store a count and the most recent edit time. No response, login or document contents.
create table public.machroui_activity (
  pid text not null, member text not null, edits bigint not null, questionnaires bigint not null,
  last_edit timestamptz not null, primary key(pid,member)
);
alter table public.machroui_activity enable row level security;
revoke all on public.machroui_activity from public,anon,authenticated;
grant select on public.machroui_activity to authenticated;
create policy activity_owner on public.machroui_activity for select to authenticated
 using ((select public.payg_is_admin()));

create schema machroui_private;
revoke all on schema machroui_private from public,anon,authenticated;
create function machroui_private.count_edit() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  who text := lower(auth.jwt()->>'email');
  project text;
  forms integer := 0;
begin
  if auth.uid() is null or who is null then return null; end if;
  if tg_table_name='machroui_projects' then project:=new.id;
  else project:=new.pid; forms:=1; end if;
  if exists(select 1 from public.machroui_assignments a where a.project_id=project and a.member=who) then
    insert into public.machroui_activity as stats(pid,member,edits,questionnaires,last_edit)
      values(project,who,1-forms,forms,now())
      on conflict(pid,member) do update set edits=stats.edits+excluded.edits,
      questionnaires=stats.questionnaires+excluded.questionnaires,last_edit=now();
  end if;
  return null;
exception when others then
  -- Optional counters must never interrupt saving a project or publishing a survey.
  raise warning 'MACHROUI activity unavailable %',sqlstate;
  return null;
end $$;
revoke all on function machroui_private.count_edit() from public,anon,authenticated;
create trigger machroui_count_revision after update of rev on public.machroui_projects
  for each row when (old.rev is distinct from new.rev) execute function machroui_private.count_edit();
create trigger machroui_count_questionnaire after insert on public.machroui_editions
  for each row execute function machroui_private.count_edit();
