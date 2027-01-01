-- No prompts, recordings, provider credentials or customer billing data.
create table machroui_private.ai_decisions (
 id uuid primary key default gen_random_uuid(),
 uid uuid not null, actor text not null, pid text not null, task text not null, model text not null,
 signature text not null, created timestamptz not null default now(),
 expires timestamptz not null default now()+interval '30 minutes',
 state text not null default 'pending' check (state in ('pending','approved','rejected','used')),
 decided timestamptz, redeemed timestamptz, grant_id text
);
create index ai_decisions_request on machroui_private.ai_decisions(uid,signature,created desc);
create index ai_decisions_queue on machroui_private.ai_decisions(state,expires);
create table machroui_private.ai_free_confirmation (
 singleton boolean primary key check(singleton), grant_id text not null, expires timestamptz not null
);
alter table machroui_private.ai_decisions enable row level security;
alter table machroui_private.ai_free_confirmation enable row level security;
revoke all on machroui_private.ai_decisions,machroui_private.ai_free_confirmation from public,anon,authenticated;

-- A decision covers one actor, project, input fingerprint and provider model.
create function public.machroui_review_ai(
 command text, ticket uuid default null, grant_key text default null,
 project text default null, operation text default null, engine text default null,
 digest_key text default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor_id uuid:=auth.uid(); who text:=lower(auth.jwt()->>'email');
 principal boolean:=coalesce(public.payg_is_admin(),false);
 r machroui_private.ai_decisions;
begin
 if actor_id is null or who is null or not (principal or coalesce(public.payg_is_supervisor(),false))
 then raise insufficient_privilege; end if;
 if grant_key is not null and grant_key !~ '^[0-9a-f]{64}$' then raise invalid_parameter_value; end if;
 if command='request' then
   if project is null or operation is null or engine is null or digest_key is null
    or digest_key !~ '^[0-9a-f]{64}$'
    or operation not in ('study','jury','speak','transcribe','practice','survey-design','follow','grade')
    or engine not in ('google/gemini-2.5-flash-lite','openai/gpt-4.1-mini','openai/tts-1','openai/gpt-4o-mini-transcribe')
    or not ((principal and project='-') or exists(
      select 1 from public.machroui_projects p where p.id=project and p.expires_at is null
      and ((principal and p.owner_id=actor_id) or exists(
       select 1 from public.machroui_assignments a where a.member=who and a.project_id=p.id))))
    then raise insufficient_privilege; end if;
   if grant_key is not null and exists(select from machroui_private.ai_free_confirmation
     where grant_id=grant_key and expires>now()) then return '"free"'::jsonb; end if;
   perform pg_advisory_xact_lock(51921,hashtext(actor_id::text));
   delete from machroui_private.ai_decisions where expires<now()-interval '30 days';
   select * into r from machroui_private.ai_decisions
    where uid=actor_id and actor=who and signature=digest_key and pid=project and task=operation
    and model=engine and expires>now() and state<>'used' order by created desc limit 1 for update;
   if found then
     if r.state='approved' and grant_key is not null and r.grant_id=grant_key then
       update machroui_private.ai_decisions set state='used',redeemed=now() where id=r.id;
       return '"once"'::jsonb;
     elsif r.state='approved' then
       update machroui_private.ai_decisions set state='pending',grant_id=null,decided=null where id=r.id;
       return '"pending"'::jsonb;
     end if;
     return to_jsonb(r.state);
   end if;
   if (select count(*) from machroui_private.ai_decisions where uid=actor_id and created>now()-interval '30 minutes')>=25
      then return '"limited"'::jsonb; end if;
   insert into machroui_private.ai_decisions(uid,actor,pid,task,model,signature) values(actor_id,who,project,operation,engine,digest_key);
   return '"pending"'::jsonb;
 end if;
 if not principal then raise insufficient_privilege; end if;
 if command='count' then
   return to_jsonb((select count(*) from machroui_private.ai_decisions where state='pending' and expires>now()));
 elsif command='queue' then
   return jsonb_build_object('confirmed',exists(select from machroui_private.ai_free_confirmation where grant_id=grant_key and expires>now()),
    'rows',coalesce((select jsonb_agg(jsonb_build_object('id',id,'actor',actor,'pid',pid,'task',task,'model',model,'created',created,'expires',expires)
     order by created) from machroui_private.ai_decisions where state='pending' and expires>now()),'[]'::jsonb));
 elsif command='free' and grant_key is not null then
   insert into machroui_private.ai_free_confirmation values(true,grant_key,now()+interval '30 days')
    on conflict(singleton) do update set grant_id=excluded.grant_id,expires=excluded.expires;
   update machroui_private.ai_decisions set expires=now() where state in ('pending','approved') and expires>now();
 elsif command='pause' then
   delete from machroui_private.ai_free_confirmation;
   update machroui_private.ai_decisions set state='rejected',decided=now() where state='approved' and expires>now();
 elsif command='reject' or (command='approve' and grant_key is not null) then
   update machroui_private.ai_decisions set state=case when command='approve' then 'approved' else 'rejected' end,
    decided=now(), grant_id=case when command='approve' then grant_key else null end,
    expires=now()+interval '15 minutes' where id=ticket and state='pending' and expires>now();
   return to_jsonb(found);
 else raise invalid_parameter_value;
 end if;
 return 'true'::jsonb;
end $$;
revoke all on function public.machroui_review_ai(text,uuid,text,text,text,text,text) from public,anon;
grant execute on function public.machroui_review_ai(text,uuid,text,text,text,text,text) to authenticated;
