-- DEMONSTRATION DATA ONLY. Fictional. Never run this on the production project.
-- Use a separate development project or a local Supabase instance.
insert into public.employee_ranks (name, sort_order) values
  ('Trainee', 1), ('Mechanic', 2), ('Senior Mechanic', 3), ('Lead Mechanic', 4), ('Manager', 5), ('Owner', 6)
on conflict do nothing;
insert into public.services (name, category, price, duration_minutes, sort_order) values
  ('Full service', 'Servicing', 1200, 120, 1), ('Tyre change', 'Wheels', 800, 60, 2),
  ('Diagnostics', 'Repairs', 500, 60, 3), ('Engine repair', 'Repairs', 3500, 240, 4),
  ('Performance tune', 'Tuning', 4500, 180, 5), ('Turbo upgrade', 'Tuning', 8000, 240, 6),
  ('Brake service', 'Repairs', 1500, 90, 7), ('Wheel alignment', 'Wheels', 600, 60, 8)
on conflict do nothing;
insert into public.bays (name, sort_order) values ('Bay 1', 1), ('Bay 2', 2), ('Bay 3', 3) on conflict do nothing;
insert into public.vacancies (title, description, employment_type, sort_order) values
  ('Mechanic', 'Servicing, repairs and tuning on customer vehicles.', 'Full time', 1),
  ('Trainee Mechanic', 'Learn the trade alongside the senior team.', 'Part time', 2);
update public.business_settings set phone = '555-0100', open_time = '09:00', close_time = '18:00',
  labour_rate = 400, booking_capacity = 12;
insert into public.employees (character_name, rank_id, start_date, status, access_role)
select n, (select id from public.employee_ranks where name = r), d::date, 'active', 'mechanic'
from (values ('Demo Mechanic One', 'Mechanic', '2026-01-10'), ('Demo Mechanic Two', 'Trainee', '2026-03-02')) v(n, r, d);
