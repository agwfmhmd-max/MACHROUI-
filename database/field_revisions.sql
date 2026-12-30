-- Preserve counters, original submission times, old anonymous returns and edition history.
-- respondent keeps the existing per-survey browser HMAC for single submissions.
alter table public.machroui_fields add column edits bigint not null default 0;
alter table public.machroui_return_info add column mail_key text;
create unique index machroui_one_email on public.machroui_return_info (pid,mail_key)
  where mail_key is not null;

-- No email, public URL or reply number is sufficient to recover a response.
create function public.machroui_field_mine(handle text, version_no int, signature text, visitor text, with_data boolean)
returns jsonb language sql stable security definer set search_path='' as $$
 select case when with_data then jsonb_build_object(
    'edition',r.edition,'spec',case when r.edition<>f.edition then orig.spec end,
    'nonce',r.nonce,'box',r.box,'contact',i.contact)
  else jsonb_build_object('found',true) end
 from public.machroui_fields f
 join public.machroui_projects p on p.id=f.pid
 join public.machroui_editions live on live.pid=f.pid and live.edition=f.edition
 join public.machroui_return_info i on i.pid=f.pid and i.respondent=visitor
 join public.machroui_returns r on (r.pid,r.edition,r.seq)=(i.pid,i.edition,i.seq)
 join public.machroui_editions orig on orig.pid=r.pid and orig.edition=r.edition
 where f.slug=handle and f.single_reply and f.enabled and p.expires_at is null
 and f.edition=version_no and live.proof=signature and visitor ~ '^[0-9a-f]{64}$'
$$;

-- Serialize writes and policy changes. The old nonce is a revision guard, never an access credential.
create function public.machroui_field_save_once(handle text, version_no int, signature text, visitor text,
  token uuid, sealed jsonb, contact_box jsonb, email_tag text, need_email boolean,
  previous uuid, original int)
returns text language plpgsql security definer set search_path='' as $$
declare f public.machroui_fields; existing public.machroui_return_info; old_token uuid; result text;
begin
 select s.* into f from public.machroui_fields s join public.machroui_projects p on p.id=s.pid
 join public.machroui_editions e on e.pid=s.pid and e.edition=s.edition
 where s.slug=handle and s.single_reply and s.enabled and p.expires_at is null and e.proof=signature
 and s.edition=version_no and s.email_required=need_email for update of s;
 if not found or visitor is null or visitor !~ '^[0-9a-f]{64}$' or token is null
    or sealed is null or octet_length(sealed::text)>150000 or octet_length(contact_box::text)>4096
    or (need_email and contact_box is null) or (contact_box is null)<>(email_tag is null)
    or email_tag !~ '^[0-9a-f]{64}$' then return 'stale'; end if;
 select * into existing from public.machroui_return_info where pid=f.pid and respondent=visitor;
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
 if email_tag is not null and exists(select 1 from public.machroui_return_info i where i.pid=f.pid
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
 update public.machroui_return_info set mail_key=email_tag,contact=contact_box where pid=f.pid and respondent=visitor;
 return 'ok';
end $$;
revoke all on function public.machroui_field_mine(text,int,text,text,boolean),
 public.machroui_field_save_once(text,int,text,text,uuid,jsonb,jsonb,text,boolean,uuid,int) from public,anon,authenticated;
grant execute on function public.machroui_field_mine(text,int,text,text,boolean),
 public.machroui_field_save_once(text,int,text,text,uuid,jsonb,jsonb,text,boolean,uuid,int) to anon;
