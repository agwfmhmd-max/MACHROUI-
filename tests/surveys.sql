begin;
set local role authenticated;
set local app.person='principal';
select machroui_save('[{"id":"survey-demo-101","rev":1,"prior":0,"kind":"custom","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}}]');
select machroui_publish('survey-demo-101',1,true,'6dd46861-805a-42bc-bb33-8229e0bb11b8','{"questions":[{"q":"test","type":"binary"}]}',repeat('z',64));
set local role anon;
do $$declare u uuid:='6dd46861-805a-42bc-bb33-8229e0bb11b8';begin
 if has_table_privilege(current_user,'machroui_ballots','select') or has_column_privilege(current_user,'machroui_forms','proof','select') then raise exception 'anon grants';end if;
 if machroui_survey(u) is null or machroui_submit(u,u,'incorrect','{}') then raise exception 'access'; end if;
 if not machroui_submit(u,u,repeat('z',64),'{}') or not machroui_submit(u,u,repeat('z',64),'{}') then raise exception 'submit'; end if;
end$$;
set local role authenticated;
do $$begin
 if (select count(*) from machroui_ballots where project_id='survey-demo-101')<>1 or has_column_privilege(current_user,'machroui_forms','proof','select') then raise exception 'duplicate or grants';end if;
end$$;
do $$begin
 begin
 perform machroui_save_checked('[{"id":"survey-demo-101","structure":true}]');
 raise exception 'race';
 exception when sqlstate 'PT409' then null;
 end;
end$$;
-- MEMBER
set local app.person='member';
do $$begin
 if exists(select 1 from machroui_ballots where project_id='survey-demo-101') then raise exception 'visibility'; end if;
 begin
 perform machroui_publish('survey-demo-101',1,false);
 raise exception 'forbidden';
 exception when sqlstate 'PT409' then null;
 end;
end$$;
set local app.person='principal';
insert into machroui_assignments values('member','survey-demo-101');
set local app.person='member';
do $$begin
 if not exists(select 1 from machroui_ballots where project_id='survey-demo-101') then raise exception 'missing'; end if;
end$$;
set local app.person='principal';
-- ADMIN
select machroui_publish('survey-demo-101',1,false);
select machroui_publish('survey-demo-101',1,true);
update machroui_projects set expires_at=now() where id='survey-demo-101';
update machroui_projects set expires_at=null where id='survey-demo-101';
set local role anon;
do $$begin
 if machroui_survey('6dd46861-805a-42bc-bb33-8229e0bb11b8') is not null then raise exception 'archive'; end if;
end$$;
rollback;
