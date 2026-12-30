begin;
set local role authenticated;
set local app.person='principal';
select machroui_save('[{"id":"demo-field","rev":1,"prior":0,"kind":"custom","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}}]');
insert into machroui_assignments values('member','demo-field');
update machroui_features set assistant=true;
select machroui_field_edit('demo-field',0,'demo','6dd46861-805a-42bc-bb33-8229e0bb11b8','{"questions":[{"q":"test"}]}',repeat('x',64),true);
set local role anon;
do $$begin
 if has_table_privilege(current_user,'machroui_returns','select') or has_table_privilege(current_user,'machroui_features','select') then raise exception 'anon'; end if;
 if machroui_field_public('demo') is null then raise exception 'publication'; end if;
 for i in 1..2 loop
  if not machroui_field_send('demo',1,'6dd46861-805a-42bc-bb33-8229e0bb11b9',repeat('x',64),'{}') then raise exception 'send'; end if;
 end loop;
end$$;
set local role authenticated;
set local app.person='member';
do $$begin
 update machroui_features set assistant=false;
 if found then raise exception 'member features'; end if;
 if not (select assistant from machroui_features) or (select count(*) from machroui_returns)<>1 then raise exception 'settings';end if;
 begin
 perform machroui_field_edit('demo-field',1,null,'6dd46861-805a-42bc-bb33-8229e0bb11b8',null,null,false);
 raise exception 'member pause';
 exception when sqlstate 'PT403' then null;end;
end$$;
select machroui_field_edit('demo-field',1,null,'6dd46861-805a-42bc-bb33-8229e0bb11b8','{"questions":[{"q":"new"}]}',repeat('y',64),null);
set local role anon;
do $$begin
 if machroui_field_send('demo',1,'6dd46861-805a-42bc-bb33-8229e0bb11b7',repeat('x',64),'{}') then raise exception 'stale'; end if;
end$$;
set local role authenticated;
set local app.person='outside';
do $$begin
 if exists(select 1 from machroui_returns) then raise exception 'foreign'; end if;
 begin
 perform machroui_field_edit('demo-field',2,null,'6dd46861-805a-42bc-bb33-8229e0bb11b8','{"questions":[{}]}',repeat('a',64),null);
 raise exception 'unauthorized';
 exception when sqlstate 'PT403' then null; end;
end$$;
set local app.person='principal';
update machroui_projects set expires_at=now() where id='demo-field';
set local role anon;
do $$begin
 if machroui_field_public('demo') is not null then raise exception 'trashed'; end if;
end$$;
rollback;
