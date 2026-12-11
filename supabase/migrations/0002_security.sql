-- Atomic Garage 2.0 · Phase 1 · access control, audit and storage rules

-- ------------------------------------------------------------ helper functions
-- security definer so they can read employees without being blocked by its own RLS.
create function public.current_access_role() returns public.access_role
language sql stable security definer set search_path = '' as $$
  select e.access_role from public.employees e
  where e.user_id = (select auth.uid()) and e.status <> 'former'
$$;

create function public.is_management() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_access_role() = 'management', false)
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.current_access_role() is not null
$$;

revoke all on function public.current_access_role(), public.is_management(), public.is_staff() from public, anon;
grant execute on function public.current_access_role(), public.is_management(), public.is_staff() to authenticated;

-- ------------------------------------------------------------ employee guards
-- 1. Only the server (service role, no end user) may link an account or renumber a person.
-- 2. The business can never lock itself out of its last management account.
create function public.guard_employees() returns trigger
language plpgsql security definer set search_path = '' as $$
declare others integer;
begin
  if (select auth.uid()) is not null then
    if tg_op = 'INSERT' and new.user_id is not null then
      raise exception 'Accounts are linked by the invitation service only' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and (new.user_id is distinct from old.user_id
                          or new.employee_no is distinct from old.employee_no) then
      raise exception 'Account link and employee ID cannot be edited' using errcode = '42501';
    end if;
  end if;

  if tg_op in ('UPDATE', 'DELETE') and old.access_role = 'management' and old.status <> 'former'
     and old.user_id is not null
     and (tg_op = 'DELETE' or new.access_role <> 'management' or new.status = 'former') then
    select count(*) into others from public.employees e
      where e.id <> old.id and e.access_role = 'management' and e.status <> 'former' and e.user_id is not null;
    if others = 0 then
      raise exception 'There must always be one active management account' using errcode = '23514';
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger employees_guard before insert or update or delete on public.employees
  for each row execute function public.guard_employees();

-- ------------------------------------------------------------ audit trigger
create function public.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); who text; rid text;
begin
  select e.character_name into who from public.employees e where e.user_id = uid;
  rid := coalesce(to_jsonb(new)->>'id', to_jsonb(new)->>'key', to_jsonb(old)->>'id', to_jsonb(old)->>'key');
  insert into public.audit_log (actor_user_id, actor_name, action, table_name, record_id, old_data, new_data)
  values (uid, who, lower(tg_op), tg_table_name, rid,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

create trigger audit_business_settings after update on public.business_settings for each row execute function public.audit_change();
create trigger audit_employee_ranks after insert or update or delete on public.employee_ranks for each row execute function public.audit_change();
create trigger audit_employees after insert or update or delete on public.employees for each row execute function public.audit_change();
create trigger audit_services after insert or update or delete on public.services for each row execute function public.audit_change();
create trigger audit_bays after insert or update or delete on public.bays for each row execute function public.audit_change();
create trigger audit_vacancies after insert or update or delete on public.vacancies for each row execute function public.audit_change();
create trigger audit_website_content after insert or update or delete on public.website_content for each row execute function public.audit_change();

-- ------------------------------------------------------------ privileges
-- Start from nothing, then grant only what is needed. RLS decides the rows.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select (business_name, address, phone, email, discord, open_time, close_time) on public.business_settings to anon;
grant select, update on public.business_settings to authenticated;

grant select on public.services, public.vacancies, public.website_content to anon;
grant select, insert, update, delete on public.services, public.vacancies, public.bays, public.employee_ranks to authenticated;
grant select, insert, update, delete on public.website_content to authenticated;
grant select, insert, update on public.employees to authenticated;   -- no delete: people become 'former'
grant usage on sequence public.employee_no_seq to authenticated;      -- so new employee IDs can be issued
grant select on public.audit_log to authenticated;                   -- written only by the trigger

-- ------------------------------------------------------------ row level security
alter table public.business_settings enable row level security;
alter table public.employee_ranks    enable row level security;
alter table public.employees         enable row level security;
alter table public.services          enable row level security;
alter table public.bays              enable row level security;
alter table public.vacancies         enable row level security;
alter table public.website_content   enable row level security;
alter table public.audit_log         enable row level security;

-- business_settings: public business details, management-only changes.
create policy settings_public_read on public.business_settings for select to anon using (true);
create policy settings_staff_read  on public.business_settings for select to authenticated using ((select public.is_staff()));
create policy settings_mgmt_write  on public.business_settings for update to authenticated
  using ((select public.is_management())) with check ((select public.is_management()));

-- ranks: staff read, management write.
create policy ranks_staff_read on public.employee_ranks for select to authenticated using ((select public.is_staff()));
create policy ranks_mgmt_write on public.employee_ranks for all to authenticated
  using ((select public.is_management())) with check ((select public.is_management()));

-- employees: management sees everyone; everyone else sees only themselves.
create policy employees_read on public.employees for select to authenticated
  using ((select public.is_management()) or (user_id = (select auth.uid()) and (select public.is_staff())));
create policy employees_mgmt_insert on public.employees for insert to authenticated
  with check ((select public.is_management()));
create policy employees_mgmt_update on public.employees for update to authenticated
  using ((select public.is_management())) with check ((select public.is_management()));

-- services: customers see active services; management sees and edits all.
create policy services_public_read on public.services for select to anon using (is_active);
create policy services_staff_read  on public.services for select to authenticated
  using (is_active or (select public.is_management()));
create policy services_mgmt_write  on public.services for all to authenticated
  using ((select public.is_management())) with check ((select public.is_management()));

-- bays: internal.
create policy bays_staff_read on public.bays for select to authenticated using ((select public.is_staff()));
create policy bays_mgmt_write on public.bays for all to authenticated
  using ((select public.is_management())) with check ((select public.is_management()));

-- vacancies: customers see open ones.
create policy vacancies_public_read on public.vacancies for select to anon using (is_open);
create policy vacancies_staff_read  on public.vacancies for select to authenticated
  using (is_open or (select public.is_management()));
create policy vacancies_mgmt_write  on public.vacancies for all to authenticated
  using ((select public.is_management())) with check ((select public.is_management()));

-- website content: public read, management write.
create policy content_public_read on public.website_content for select to anon, authenticated using (true);
create policy content_mgmt_write  on public.website_content for all to authenticated
  using ((select public.is_management())) with check ((select public.is_management()));

-- audit log: management can read; nobody can write directly.
create policy audit_mgmt_read on public.audit_log for select to authenticated using ((select public.is_management()));

-- ------------------------------------------------------------ storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('brand', 'brand', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('employee-photos', 'employee-photos', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- brand: anyone can view (public bucket); only management changes files.
create policy brand_mgmt_write on storage.objects for all to authenticated
  using (bucket_id = 'brand' and (select public.is_management()))
  with check (bucket_id = 'brand' and (select public.is_management()));

-- employee photos: private. Management sees all; others see their own folder (named by employee id).
create policy photos_read on storage.objects for select to authenticated
  using (bucket_id = 'employee-photos' and (
    (select public.is_management())
    or exists (select 1 from public.employees e
               where e.user_id = (select auth.uid()) and e.id::text = (storage.foldername(name))[1])));
create policy photos_mgmt_write on storage.objects for all to authenticated
  using (bucket_id = 'employee-photos' and (select public.is_management()))
  with check (bucket_id = 'employee-photos' and (select public.is_management()));
