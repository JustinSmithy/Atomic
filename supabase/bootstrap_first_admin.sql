-- Run ONCE in the Supabase SQL editor, after creating the first user in
-- Authentication > Users (tick "Auto Confirm User"). Replace the two values below.
-- This is the only way the very first management account is created; every later
-- account is invited from the staff portal.
insert into public.employees (character_name, email, access_role, status, user_id)
select 'REPLACE WITH CHARACTER NAME', u.email, 'management', 'active', u.id
from auth.users u
where lower(u.email) = lower('REPLACE-WITH-EMAIL@example.com')
  and not exists (select 1 from public.employees);   -- refuses to run on a database that already has staff
