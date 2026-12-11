-- Atomic Garage 2.0 · Phase 1 · foundation schema
-- Separate project: this never touches the original Atomic Garage database.
-- Nothing here inserts fictional people, money or activity.

create type public.access_role as enum ('management', 'mechanic');
create type public.employment_status as enum ('active', 'on_leave', 'former');

-- Shared trigger: keep updated_at honest.
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- settings
-- One row only (id is always true). Values stay null until management supplies them.
create table public.business_settings (
  id               boolean primary key default true check (id),
  business_name    text not null default 'Atomic Garage'
                   check (char_length(btrim(business_name)) between 1 and 80),
  address          text check (char_length(address) <= 200),
  phone            text check (char_length(phone) <= 40),
  email            text check (char_length(email) <= 120),
  discord          text check (char_length(discord) <= 60),
  open_time        time,
  close_time       time,
  labour_rate      numeric(10,2) check (labour_rate >= 0),
  booking_capacity integer check (booking_capacity between 1 and 200),
  invoice_note     text check (char_length(invoice_note) <= 400),
  updated_at       timestamptz not null default now(),
  constraint hours_both_or_neither check ((open_time is null) = (close_time is null)),
  constraint hours_in_order check (close_time is null or close_time > open_time)
);
insert into public.business_settings (id) values (true);
create trigger business_settings_touch before update on public.business_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- ranks
-- Employment ranks are labels only. Access is the separate access_role.
create table public.employee_ranks (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index employee_ranks_name_key on public.employee_ranks (lower(btrim(name)));

-- ---------------------------------------------------------------- employees
create sequence public.employee_no_seq;
create table public.employees (
  id             uuid primary key default gen_random_uuid(),
  employee_no    text not null unique
                 default ('AG-' || lpad(nextval('public.employee_no_seq')::text, 4, '0')),
  user_id        uuid unique references auth.users (id) on delete set null,
  character_name text not null check (char_length(btrim(character_name)) between 1 and 80),
  email          text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 120),
  rank_id        uuid references public.employee_ranks (id) on delete restrict,
  start_date     date,
  status         public.employment_status not null default 'active',
  access_role    public.access_role not null default 'mechanic',
  photo_path     text check (char_length(photo_path) <= 200),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index employees_email_key on public.employees (lower(email)) where email is not null;
create index employees_rank_idx on public.employees (rank_id);
create trigger employees_touch before update on public.employees
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- services
create table public.services (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(btrim(name)) between 1 and 80),
  category         text check (char_length(category) <= 30),
  price            numeric(10,2) not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes between 15 and 1440),
  is_active        boolean not null default true,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now()
);
create unique index services_name_key on public.services (lower(btrim(name)));

-- ---------------------------------------------------------------- bays
create table public.bays (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 30),
  sort_order integer not null default 0,
  is_active  boolean not null default true
);
create unique index bays_name_key on public.bays (lower(btrim(name)));

-- ---------------------------------------------------------------- vacancies
create table public.vacancies (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (char_length(btrim(title)) between 1 and 80),
  description     text check (char_length(description) <= 400),
  employment_type text check (char_length(employment_type) <= 30),
  is_open         boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------- website content
-- A fixed list of keys: management edits values, it cannot invent new ones.
create table public.website_content (
  key        text primary key check (key in (
               'hero_headline_1', 'hero_headline_2', 'tagline',
               'hero_image', 'banner_image', 'logo_public', 'logo_staff')),
  value      text not null check (char_length(value) <= 300),
  updated_at timestamptz not null default now()
);
create trigger website_content_touch before update on public.website_content
  for each row execute function public.touch_updated_at();
-- Wording and images from the approved design. Image rows stay empty, so the
-- built-in files in assets/brand are used until a replacement is uploaded.
insert into public.website_content (key, value) values
  ('hero_headline_1', 'Performance'),
  ('hero_headline_2', 'Redefined'),
  ('tagline',         'Servicing · Tuning · Repairs');

-- ---------------------------------------------------------------- audit
create table public.audit_log (
  id            bigint generated always as identity primary key,
  occurred_at   timestamptz not null default now(),
  actor_user_id uuid,
  actor_name    text,
  action        text not null,
  table_name    text not null,
  record_id     text,
  old_data      jsonb,
  new_data      jsonb
);
create index audit_log_time_idx on public.audit_log (occurred_at desc);
