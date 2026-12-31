-- All flags and counters are per survey. Existing submissions have no inferred start.
-- A NULL preference preserves the original one-response / multiple-response defaults.
alter table public.machroui_fields
  add column edit_allowed boolean,
  add column edit_until timestamptz,
  add column timed_count bigint not null default 0,
  add column timed_ms bigint not null default 0,
  add column time_bands bigint[] not null default '{0,0,0,0}';
alter table public.machroui_return_info
  add column started_at timestamptz,
  add column revision_tag text;
create unique index machroui_receipt_editor on public.machroui_return_info(pid,revision_tag)
 where revision_tag is not null;
-- Only the existing owner policies permit editing settings / reading individual times.
grant update(edit_allowed,edit_until) on public.machroui_fields to authenticated;
grant select(started_at) on public.machroui_return_info to authenticated;

create or replace function public.machroui_field_public(handle text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('spec',e.spec,'edition',e.edition,'code',f.code,
   'once',f.single_reply,'email',f.email_required,'minutes',f.estimated_minutes,
   'editable',coalesce(f.edit_allowed,f.single_reply) and (f.edit_until is null or f.edit_until>statement_timestamp()),
   'until',f.edit_until)
 from public.machroui_fields f join public.machroui_editions e using(pid,edition)
 join public.machroui_projects p on p.id=f.pid
 where f.slug=handle and f.enabled and p.expires_at is null
$$;

-- No email, public URL or reply number is sufficient to recover a response.
create or replace function public.machroui_field_mine(handle text, version_no int, signature text, visitor text, with_data boolean)
returns jsonb language sql stable security definer set search_path='' as $$
 select case when with_data then jsonb_build_object(
    'edition',r.edition,'spec',case when r.edition<>f.edition then orig.spec end,
    'nonce',r.nonce,'box',r.box,'contact',i.contact)
  else jsonb_build_object('found',true) end
 from public.machroui_fields f
 join public.machroui_projects p on p.id=f.pid
 join public.machroui_editions live on live.pid=f.pid and live.edition=f.edition
 join public.machroui_return_info i on i.pid=f.pid and (case when f.single_reply then i.respondent=visitor else i.revision_tag=visitor end)
 join public.machroui_returns r on (r.pid,r.edition,r.seq)=(i.pid,i.edition,i.seq)
 join public.machroui_editions orig on orig.pid=r.pid and orig.edition=r.edition
 where f.slug=handle and f.enabled
 and (not with_data or (coalesce(f.edit_allowed,f.single_reply)
       and (f.edit_until is null or f.edit_until>statement_timestamp()))) and p.expires_at is null
 and f.edition=version_no and live.proof=signature and visitor ~ '^[0-9a-f]{64}$'
$$;


create or replace function public.machroui_field_submit(handle text,version_no int,token uuid,signature text,sealed jsonb,contact_box jsonb,person text)
returns text language plpgsql security definer set search_path='' as $$
declare f public.machroui_fields; n int;
  finished timestamptz; started timestamptz; elapsed bigint; band int; receipt text;
begin
 select s.* into f from public.machroui_fields s join public.machroui_projects p on p.id=s.pid
 where s.slug=handle and s.enabled and p.expires_at is null and s.edition=version_no for update of s;
 if not found or token is null or sealed is null or octet_length(sealed::text)>150000 then return 'stale'; end if;
 if not exists(select 1 from public.machroui_editions where pid=f.pid and edition=version_no and proof=signature) then return 'stale'; end if;
 if exists(select 1 from public.machroui_returns where pid=f.pid and nonce=token) then return 'ok'; end if;
 if f.total>=1000000 or f.email_required<>(contact_box is not null) or f.single_reply<>(person is not null)
   or octet_length(contact_box::text)>4096 or person !~ '^[a-f0-9]{64}$' then return 'stale'; end if;
 if f.single_reply and exists(select 1 from public.machroui_return_info where pid=f.pid and respondent=person) then return 'duplicate'; end if;
 -- The server checks the start ticket before attaching the timestamp to the envelope.
 -- Keep timing outside the encrypted response visible to project members.
 finished:=clock_timestamp();
 if (sealed->>'start_ms') ~ '^[0-9]{13}$' then
   started:=to_timestamp((sealed->>'start_ms')::bigint / 1000.0);
   if started>finished then started:=null; end if;
 end if;
 if not f.single_reply and (sealed->>'receipt') ~ '^[0-9a-f]{64}$' then receipt:=sealed->>'receipt'; end if;
 sealed:=sealed-'start_ms'-'receipt';
 update public.machroui_editions set replies=replies+1 where pid=f.pid and edition=version_no returning replies into n;
 insert into public.machroui_returns(pid,edition,seq,nonce,box) values(f.pid,version_no,n,token,sealed);
 insert into public.machroui_return_info(pid,edition,seq,contact,respondent,revision_tag,started_at,submitted_at)
   values(f.pid,version_no,n,contact_box,person,receipt,started,finished);
 if started is not null then
   elapsed:=round(extract(epoch from (finished-started))*1000)::bigint;
   band:=case when elapsed<60000 then 1 when elapsed<180000 then 2 when elapsed<300000 then 3 else 4 end;
   update public.machroui_fields set timed_count=timed_count+1,timed_ms=timed_ms+elapsed,
    time_bands[band]=time_bands[band]+1 where pid=f.pid;
 end if;
 update public.machroui_fields set total=total+1 where pid=f.pid;
 return 'ok';
end $$;

-- Serialize writes and policy changes. The old nonce is a revision guard, never an access credential.
create or replace function public.machroui_field_save_once(handle text, version_no int, signature text, visitor text,
  token uuid, sealed jsonb, contact_box jsonb, email_tag text, need_email boolean,
  previous uuid, original int)
returns text language plpgsql security definer set search_path='' as $$
declare f public.machroui_fields; existing public.machroui_return_info; old_token uuid; result text;
begin
 select s.* into f from public.machroui_fields s join public.machroui_projects p on p.id=s.pid
 join public.machroui_editions e on e.pid=s.pid and e.edition=s.edition
 where s.slug=handle and (s.single_reply or previous is not null) and s.enabled and p.expires_at is null and e.proof=signature
 and s.edition=version_no and s.email_required=need_email for update of s;
 if not found or visitor is null or visitor !~ '^[0-9a-f]{64}$' or token is null
    or sealed is null or octet_length(sealed::text)>150000 or octet_length(contact_box::text)>4096
    or (need_email and contact_box is null) or (contact_box is null)<>(email_tag is null)
    or email_tag !~ '^[0-9a-f]{64}$' then return 'stale'; end if;
 -- Check at write time after acquiring the row lock, even for an already open form.
 if previous is not null and (not coalesce(f.edit_allowed,f.single_reply)
   or (f.edit_until is not null and clock_timestamp()>=f.edit_until)) then return 'locked'; end if;
 select * into existing from public.machroui_return_info where pid=f.pid
  and (case when f.single_reply then respondent=visitor else revision_tag=visitor end);
 if found then
   select nonce into old_token from public.machroui_returns where pid=f.pid and edition=existing.edition and seq=existing.seq;
   if token=old_token then return 'ok'; end if;
   if previous is null then return 'duplicate'; end if;
   if previous is distinct from old_token or original is distinct from existing.edition
     or (existing.mail_key is not null and existing.mail_key is distinct from email_tag) then return 'stale'; end if;
 elsif previous is not null or original is distinct from f.edition then return 'stale';
 end if;
 if exists(select 1 from public.machroui_returns where pid=f.pid and nonce=token) then return 'stale'; end if;
 -- Older single-email submissions stored their tag in respondent and cannot be claimed by email.
 if f.single_reply and email_tag is not null and exists(select 1 from public.machroui_return_info i where i.pid=f.pid
    and (i.respondent=email_tag or i.mail_key=email_tag) and i.respondent is distinct from visitor)
    then return 'duplicate'; end if;
 if previous is null then
   result:=public.machroui_field_submit(handle,version_no,token,signature,sealed,contact_box,visitor);
   if result<>'ok' then return result; end if;
 else
   update public.machroui_returns set nonce=token,box=sealed
    where pid=f.pid and edition=existing.edition and seq=existing.seq;
   update public.machroui_fields set edits=edits+1 where pid=f.pid;
 end if;
 update public.machroui_return_info set mail_key=case when f.single_reply then email_tag end,contact=contact_box
   where pid=f.pid and (case when f.single_reply then respondent=visitor else revision_tag=visitor end);
 return 'ok';
end $$;
