begin;
set local role authenticated;
set local app.person='principal';
select machroui_save('[{"id":"demo-one","rev":1,"prior":0,"kind":"takaful","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}},{"id":"demo-two","rev":1,"prior":0,"kind":"solar","payload":{"format":"machroui/1","data":"test","generation":"1","iv":"","tag":""}}]');
insert into machroui_assignments values('member','demo-one');
set local app.person='member';
do $$
declare
 g text:=repeat('e',64); sig text:=repeat('f',64); k uuid;
begin
 if machroui_review_ai('request',null,g,'demo-one','study','google/gemini-2.5-flash-lite',sig)<>'"pending"' then raise exception 'must stop'; end if;
 begin perform machroui_review_ai('count'); raise exception 'member saw count'; exception when insufficient_privilege then null; end;
 begin perform machroui_review_ai('queue'); raise exception 'member saw queue'; exception when insufficient_privilege then null; end;
 begin perform machroui_review_ai('free',null,g); raise exception 'member approved'; exception when insufficient_privilege then null; end;
 perform set_config('app.person','principal',true);
 if machroui_review_ai('count')<>'1'::jsonb then raise exception 'wrong count'; end if;
 k:=(machroui_review_ai('queue')->'rows'->0->>'id')::uuid;
 if machroui_review_ai('approve',k,g)<>'true' or machroui_review_ai('approve',k,g)<>'false' then raise exception 'approve once'; end if;
 perform set_config('app.person','member',true);
 if machroui_review_ai('request',null,g,'demo-one','study','google/gemini-2.5-flash-lite',sig)<>'"once"' then raise exception 'approval'; end if;
 if machroui_review_ai('request',null,g,'demo-one','study','google/gemini-2.5-flash-lite',sig)<>'"pending"' then raise exception 'replay'; end if;
 perform set_config('app.person','principal',true);
 k:=(machroui_review_ai('queue')->'rows'->0->>'id')::uuid;
 perform machroui_review_ai('reject',k);
 perform set_config('app.person','member',true);
 if machroui_review_ai('request',null,g,'demo-one','study','google/gemini-2.5-flash-lite',sig)<>'"rejected"' then raise exception 'denied'; end if;
 perform set_config('app.person','principal',true);
 perform machroui_review_ai('free',null,g);
 perform set_config('app.person','member',true);
 if machroui_review_ai('request',null,g,'demo-one','study','google/gemini-2.5-flash-lite',sig)<>'"free"' then raise exception 'confirmed'; end if;
 if machroui_review_ai('request',null,repeat('a',64),'demo-one','study','google/gemini-2.5-flash-lite',repeat('c',64))<>'"pending"' then raise exception 'balance changed'; end if;
end$$;
rollback;
