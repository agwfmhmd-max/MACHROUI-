-- Keep the owner's original authentication identity and project ownership intact.
-- No creation of auth identities, no project or assignment changes.
do $$
begin
  if (select count(*) from auth.users where lower(email) in
        ('agwfmhmd@gmail.com','i21567.etu@iscae.mr','encadrement@gmail.com')
        and email_confirmed_at is not null and deleted_at is null) <> 3
    then raise exception 'Expected three existing verified accounts'; end if;
  update public.payg_supervisors set name='MDA-Dv'
    where email='agwfmhmd@gmail.com' and is_admin and name in ('MDA','MDA-Dv');
  if not found then raise exception 'Owner not found'; end if;
  if exists(select 1 from public.payg_supervisors where email in
       ('i21567.etu@iscae.mr','encadrement@gmail.com') and is_admin)
    then raise exception 'Role mismatch'; end if;
  insert into public.payg_supervisors(email,name,is_admin)
    values ('i21567.etu@iscae.mr','MDA',false),('encadrement@gmail.com','Encadrement',false)
    on conflict(email) do update set name=excluded.name where not payg_supervisors.is_admin;
end $$;
