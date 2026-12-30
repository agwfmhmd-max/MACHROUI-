-- Only for the isolated test database with mock roles from tests/access.sql.
begin;
set local role authenticated;
set local app.person='principal';
select machroui_save('[{"id":"controls-01","rev":1,"prior":0,"kind":"custom","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}}]');
insert into machroui_assignments values('member','controls-01') on conflict(member) do update set project_id=excluded.project_id;
select machroui_field_edit('controls-01',0,'controls','6dd46861-805a-42bc-bb33-8229e0bb11b8','{"questions":[{"q":"test"}]}',repeat('x',64),true);
update machroui_fields set single_reply=true,email_required=true where pid='controls-01';
insert into machroui_reports(pid,options) values ('controls-01','{"size":14}');
set local role anon;
do $$declare t uuid:=gen_random_uuid();
begin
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
rollback;
