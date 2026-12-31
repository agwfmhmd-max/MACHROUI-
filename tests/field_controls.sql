-- Only for the isolated test database with mock roles from tests/access.sql.
begin;
set local role authenticated;
set local app.person='principal';
select machroui_save('[{"id":"controls-01","rev":1,"prior":0,"kind":"custom","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}}]');
insert into machroui_assignments values('member','controls-01') on conflict(member) do update set project_id=excluded.project_id;
select machroui_field_edit('controls-01',0,'controls','6dd46861-805a-42bc-bb33-8229e0bb11b8','{"questions":[{"q":"test"}]}',repeat('x',64),true);
update machroui_fields set single_reply=true,email_required=true where pid='controls-01';
update machroui_fields set estimated_minutes=3 where pid='controls-01';
do $$begin
 if (select edition from machroui_fields where pid='controls-01')<>1 then raise exception 'duration changed edition'; end if;
 begin
  update machroui_fields set estimated_minutes=0 where pid='controls-01';
  raise exception 'accepted zero minutes';
 exception when check_violation then null;end;
end$$;
insert into machroui_reports(pid,options) values ('controls-01','{"size":14}');
set local role anon;
do $$declare t uuid:=gen_random_uuid();
begin
 if public.machroui_field_public('controls')->>'minutes' is distinct from '3' then raise exception 'public display time';end if;
 if machroui_field_send('controls',1,t,repeat('x',64),'{}') then raise exception 'old route'; end if;
 if machroui_field_submit('controls',1,t,repeat('x',64),'{}',null,repeat('b',64))<>'stale' then raise exception 'missing email'; end if;
 for i in 1..2 loop
  if machroui_field_submit('controls',1,t,repeat('x',64),'{}','{}',repeat('b',64))<>'ok' then raise exception 'retry';end if;
 end loop;
 if machroui_field_submit('controls',1,gen_random_uuid(),repeat('x',64),'{}','{}',repeat('b',64))<>'duplicate' then raise exception 'repeat';end if;
end$$;
set local role authenticated;
set local app.person='member';
do $$begin
 if exists(select seq from machroui_return_info) then raise exception 'member saw private data';end if;
 update machroui_fields set edit_allowed=false,edit_until=now() where pid='controls-01';
 if found then raise exception 'member scheduled closure';end if;
 if exists(select started_at from machroui_return_info) then raise exception 'individual timings leaked';end if;
 update machroui_fields set estimated_minutes=1 where pid='controls-01';
 if found then raise exception 'member modified duration';end if;
 update machroui_fields set single_reply=false where pid='controls-01';
 if found then raise exception 'member changed collection';end if;
 update machroui_reports set options='{}' where pid='controls-01';
 if found then raise exception 'member changed formatting';end if;
 if (select count(*) from machroui_returns where pid='controls-01')<>1 then raise exception 'missing aggregate';end if;
end$$;
set local app.person='principal';
do $$begin
 if not exists(select seq from machroui_return_info where pid='controls-01' and submitted_at is not null) then raise exception 'missing time';end if;
end$$;
-- New submissions cannot replace a reply, even with a different address.
set local role anon;
do $$declare
 browser text:=repeat('1',64); email text:=repeat('2',64); sig text:=repeat('x',64);
 t uuid:=gen_random_uuid(); replacement uuid:=gen_random_uuid();
begin
 if machroui_field_save_once('controls',1,sig,browser,t,'{"v":1}','{}',email,true,null,1)<>'ok'
  then raise exception 'initial'; end if;
 if machroui_field_save_once('controls',1,sig,browser,gen_random_uuid(),'{}','{}',repeat('3',64),true,null,1)<>'duplicate'
  then raise exception 'same browser'; end if;
 if machroui_field_save_once('controls',1,sig,repeat('4',64),gen_random_uuid(),'{}','{}',email,true,null,1)<>'duplicate'
  then raise exception 'same address'; end if;
 if machroui_field_mine('controls',1,sig,repeat('3',64),true) is not null
   or machroui_field_mine('controls',1,repeat('z',64),browser,true) is not null
   or machroui_field_mine('controls',1,sig,browser,false) ? 'box'
   then raise exception 'disclosure'; end if;
 if machroui_field_save_once('controls',1,sig,repeat('5',64),replacement,'{}','{}',email,true,t,1)<>'stale'
  then raise exception 'wrong browser'; end if;
 for i in 1..2 loop
  if machroui_field_save_once('controls',1,sig,browser,replacement,'{"v":2}','{}',email,true,t,1)<>'ok'
    then raise exception 'revision and retry'; end if;
 end loop;
 if machroui_field_save_once('controls',1,sig,browser,gen_random_uuid(),'{}','{}',email,true,t,1)<>'stale'
  then raise exception 'stale copy'; end if;
 if machroui_field_mine('controls',1,sig,browser,true)#>>'{box,v}' is distinct from '2'
  then raise exception 'did not update'; end if;
end$$;
set local role authenticated;
do $$begin
 if (select total<>2 or edits<>1 from machroui_fields where slug='controls')
   or (select replies<>2 from machroui_editions where pid='controls-01' and edition=1)
   then raise exception 'incorrect counts'; end if;
end$$;
-- Both the read and write paths must lock after the deadline, including existing tabs.
update machroui_fields set edit_allowed=true,edit_until=now()-interval '1 minute' where pid='controls-01';
set local role anon;
do $$declare sig text:=repeat('x',64); visitor text:=repeat('1',64); token uuid:=gen_random_uuid();
begin
 if machroui_field_mine('controls',1,sig,visitor,true) is not null
 or machroui_field_mine('controls',1,sig,visitor,false) is null then raise exception 'locked response'; end if;
 if machroui_field_save_once('controls',1,sig,visitor,gen_random_uuid(),'{}','{}',repeat('2',64),true,gen_random_uuid(),1)<>'locked'
 then raise exception 'locked revision';end if;
 for i in 1..2 loop
 if machroui_field_save_once('controls',1,sig,repeat('6',64),token,
  jsonb_build_object('start_ms',floor(extract(epoch from clock_timestamp()-interval '2 minutes')*1000)::bigint),
  '{}',repeat('7',64),true,null,1)<>'ok' then raise exception 'collection should stay open';end if;
 end loop;
end$$;
set local role authenticated;
do $$begin
 if not exists(select 1 from machroui_fields where pid='controls-01' and timed_count=1 and timed_ms between 119000 and 125000
   and time_bands[2]=1 and total=3 and edits=1) then raise exception 'incorrect time statistics';end if;
 if exists(select 1 from machroui_returns where pid='controls-01' and box ? 'start_ms') then raise exception 'start exposed';end if;
end$$;
rollback;
