begin;
set local role authenticated;
set local app.person='principal';
select machroui_save('[{"id":"demo-one","rev":1,"prior":0,"kind":"takaful","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}},{"id":"demo-two","rev":1,"prior":0,"kind":"solar","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}}]');
insert into machroui_assignments values('member','demo-one');
insert into machroui_access(feature,audience,targets,ends) values ('oral','projects','{demo-one}',null),('speech','members','{member}',null),('coach','all','{}',now()),('usage','none','{}',null),('progress','all','{}',null),('archive','all','{}',null);
insert into machroui_budget values ('rate','text',null,0.01),('member','member',2,null);
update machroui_projects set rev=2,payload=jsonb_set(payload,'{generation}','"2"');
set local app.person='member';
do $$begin
 if cardinality(machroui_available())<>4 or cardinality(machroui_available('demo-two'))<>0 then raise exception 'grants'; end if;
 if (select count(*) from machroui_archive)<>1 then raise exception 'archive'; end if;
 if exists(select from machroui_access) or exists(select from machroui_budget) then raise exception 'policy'; end if;
 update machroui_access set audience='all'; if found then raise exception 'changed'; end if;
 insert into machroui_practice(pid,topic,mark,seconds) values('demo-one','speech',15,45);
 if not machroui_charge('demo-one','text') or not machroui_charge('demo-one','text') or machroui_charge('demo-one','text') or machroui_charge('demo-two','text') then raise exception 'quota'; end if;
 if exists(select from machroui_usage) then raise exception 'leak'; end if;
end$$;
set local app.person='principal';
do $$begin
 if (select sum(estimate) from machroui_usage)<>0.02 then raise exception 'cost'; end if;
end$$;
update machroui_access set audience='none';
set local app.person='member';
do $$begin
 if exists(select from machroui_archive) or exists(select from machroui_practice) or cardinality(machroui_available())<>0 then raise exception 'revocation'; end if;
end$$;
rollback;
