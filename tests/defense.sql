begin;
set local role authenticated;
set local app.person='principal';
select public.machroui_set_tool('jury',array['member']);
select public.machroui_set_tool('defense',array['*']);
select machroui_save('[{"id":"test-activity","rev":1,"prior":0,"kind":"takaful","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}}]');
insert into machroui_assignments values('member','test-activity');
set local app.person='member';
update machroui_projects set rev=2 where id='test-activity';
do $$begin
 if (select count(*) from machroui_tools)<>2 or exists(select from machroui_activity) then raise exception 'member'; end if;
 begin
   perform public.machroui_set_tool('jury',array['*']);
   raise exception 'scope';
 exception when sqlstate 'PT403' then null; end;
 delete from machroui_tools;
 if found then raise exception 'deleted'; end if;
end$$;
set local app.person='other';
do $$begin
 if (select count(*) from machroui_tools)<>1 or exists(select from machroui_tools where feature='jury') then raise exception 'other'; end if;
end$$;
set local app.person='principal';
do $$begin
 if not exists(select from machroui_activity where pid='test-activity' and member='member' and edits=1) then raise exception 'activity'; end if;
end$$;
select public.machroui_set_tool('jury','{}'::text[]);
set local app.person='member';
do $$begin
 if exists(select from machroui_tools where feature='jury') then raise exception 'revocation'; end if;
end$$;
rollback;
