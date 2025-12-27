-- eFoil Racing ry - Member Portal schema (MVP)

create extension if not exists pgcrypto;

-- Utility: updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Member profile (1:1 with auth.users)
create table if not exists public.member_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  bio text,
  city text,
  opt_in_public boolean not null default false,
  public_slug text unique,
  public_approved boolean not null default false,
  is_admin boolean not null default false,
  license_to_fly_completed_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_member_profiles_updated_at
before update on public.member_profiles
for each row execute function public.set_updated_at();

-- Security helper: admin flag lives in member_profiles.
-- This function is SECURITY DEFINER so it can be used inside RLS policies.
-- IMPORTANT: define this AFTER member_profiles exists.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.member_profiles
    where id = auth.uid()
      and is_admin = true
  );
$$;

-- Automatically create a member_profiles row when a new auth user is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.member_profiles (id, full_name, license_to_fly_completed_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', null),
    null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Attendance events (admin-managed)
create table if not exists public.attendance_events (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.member_profiles(id) on delete cascade,
  event_date date not null,
  event_type text not null default 'session' check (event_type in ('session', 'license_to_fly', 'other')),
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Achievements catalog
create table if not exists public.achievement_definitions (
  key text primary key,
  title text not null,
  description text not null,
  tags text[] not null default '{}'::text[],
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- Member achievement states
create table if not exists public.member_achievements (
  member_id uuid not null references public.member_profiles(id) on delete cascade,
  achievement_key text not null references public.achievement_definitions(key) on delete cascade,
  status text not null default 'locked' check (status in ('locked', 'in_progress', 'achieved')),
  progress_note text,
  achieved_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (member_id, achievement_key)
);

create trigger set_member_achievements_updated_at
before update on public.member_achievements
for each row execute function public.set_updated_at();

-- Suggestions templates (simple rules-based in MVP)
create table if not exists public.suggestion_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  enabled boolean not null default true,
  sort int not null default 0,
  criteria jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_suggestion_templates_updated_at
before update on public.suggestion_templates
for each row execute function public.set_updated_at();

-- RLS
alter table public.member_profiles enable row level security;
alter table public.attendance_events enable row level security;
alter table public.achievement_definitions enable row level security;
alter table public.member_achievements enable row level security;
alter table public.suggestion_templates enable row level security;

-- member_profiles policies
drop policy if exists "Members can read own profile" on public.member_profiles;
create policy "Members can read own profile"
on public.member_profiles
for select
to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "Members can update own profile" on public.member_profiles;
create policy "Members can update own profile"
on public.member_profiles
for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "Public profiles are readable" on public.member_profiles;
create policy "Public profiles are readable"
on public.member_profiles
for select
to anon
using (opt_in_public = true and public_approved = true);

-- attendance_events policies
drop policy if exists "Members can read own attendance" on public.attendance_events;
create policy "Members can read own attendance"
on public.attendance_events
for select
to authenticated
using (member_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage attendance" on public.attendance_events;
create policy "Admins manage attendance"
on public.attendance_events
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- achievement_definitions policies
drop policy if exists "Authenticated can read achievements" on public.achievement_definitions;
create policy "Authenticated can read achievements"
on public.achievement_definitions
for select
to authenticated
using (true);

drop policy if exists "Admins manage achievements" on public.achievement_definitions;
create policy "Admins manage achievements"
on public.achievement_definitions
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- member_achievements policies
drop policy if exists "Members can read own achievement status" on public.member_achievements;
create policy "Members can read own achievement status"
on public.member_achievements
for select
to authenticated
using (member_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage member achievements" on public.member_achievements;
create policy "Admins manage member achievements"
on public.member_achievements
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- suggestion_templates policies
drop policy if exists "Authenticated can read suggestions" on public.suggestion_templates;
create policy "Authenticated can read suggestions"
on public.suggestion_templates
for select
to authenticated
using (enabled = true or public.is_admin());

drop policy if exists "Admins manage suggestions" on public.suggestion_templates;
create policy "Admins manage suggestions"
on public.suggestion_templates
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());


