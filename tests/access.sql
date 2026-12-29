-- Transactional RLS smoke test, supplied with test principals, no real survey data.
begin;
set local role authenticated;
set local app.person='principal';
select machroui_save('[{"id":"demo-one","rev":1,"prior":0,"kind":"takaful","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}},{"id":"demo-two","rev":1,"prior":0,"kind":"solar","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}}]');
insert into machroui_assignments values('member','demo-one');
set local app.person='member';
do $$begin
 if (select count(*) from machroui_projects)<>1 or exists(select from payg_hypotheses) then raise exception 'scope'; end if;
 update machroui_projects set rev=2 where id='demo-one';
 if not found then raise exception 'member save'; end if;
 update machroui_projects set rev=2 where id='demo-two';
 if found then raise exception 'cross write'; end if;
 delete from machroui_assignments;
 if found then raise exception 'member unassignment'; end if;
end$$;
set local app.person='principal';
update machroui_projects set expires_at=now() where id='demo-one';
do $$begin
 if exists(select from machroui_assignments) or not exists (select from machroui_projects where expires_at=now()+interval '1 month') then raise exception 'trash'; end if;
 begin
   insert into machroui_assignments values('member','demo-one');
   raise exception 'cannot assign a trashed record';
 exception when sqlstate 'PT409' then null;
 end;
end$$;
update machroui_projects set expires_at=null where id='demo-one';
insert into machroui_assignments values('member','demo-two');
set local app.person='member';
do $$begin
 if not exists(select from payg_hypotheses where project_key='solar-payg-mauritanie-2027') then raise exception 'solar'; end if;
end$$;
rollback;
