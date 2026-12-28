-- Run this SQL in Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  full_name text not null,
  department text,
  role text not null default 'employee' check (role in ('admin','employee')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.attendance (
  id bigint generated always as identity primary key,
  employee_id uuid not null references public.profiles(id) on delete cascade,
  work_date date not null,
  status text not null check (status in ('present','absent','late','leave')),
  note text,
  marked_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(employee_id, work_date)
);
create index if not exists attendance_work_date_idx on public.attendance(work_date);
alter table public.profiles enable row level security;
alter table public.attendance enable row level security;

-- Helper: check whether the signed-in user is an active admin.
create or replace function public.is_active_admin()
returns boolean language sql stable security definer
set search_path = public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin' and p.active=true); $$;
revoke all on function public.is_active_admin() from public;
grant execute on function public.is_active_admin() to authenticated;

drop policy if exists "profile read self or admin" on public.profiles;
create policy "profile read self or admin" on public.profiles
for select to authenticated using (
  (id=auth.uid() and active=true) or public.is_active_admin()
);

drop policy if exists "attendance read own or admin" on public.attendance;
create policy "attendance read own or admin" on public.attendance
for select to authenticated using (
  (employee_id=auth.uid() and exists (
    select 1 from public.profiles p where p.id=auth.uid() and p.active=true
  )) or public.is_active_admin()
);

drop policy if exists "admin insert attendance" on public.attendance;
create policy "admin insert attendance" on public.attendance
for insert to authenticated with check (public.is_active_admin());

drop policy if exists "admin update attendance" on public.attendance;
create policy "admin update attendance" on public.attendance
for update to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

drop policy if exists "admin delete attendance" on public.attendance;
create policy "admin delete attendance" on public.attendance
for delete to authenticated using (public.is_active_admin());

grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.attendance to authenticated;
grant usage, select on sequence public.attendance_id_seq to authenticated;
