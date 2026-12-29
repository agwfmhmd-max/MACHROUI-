-- A questionnaire may be published while a second tab is saving structural edits.
-- Lock in ID order (same order as machroui_save) and reject racing edits.
create function public.machroui_save_checked(batch jsonb) returns void
language plpgsql security invoker set search_path='' as $$
declare item jsonb;
begin
 for item in select value from jsonb_array_elements(batch) order by value->>'id' loop
  perform id from public.machroui_projects where id=item->>'id' for update;
  if (item->>'structure')::boolean and exists(
    select 1 from public.machroui_forms where project_id=item->>'id'
  ) then raise sqlstate 'PT409' using message='published'; end if;
 end loop;
 perform public.machroui_save(batch);
end $$;
revoke all on function public.machroui_save_checked(jsonb) from public, anon;
grant execute on function public.machroui_save_checked(jsonb) to authenticated;
