-- STARTER SCHEMA ONLY. Review and test policies before production use.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  bio text default '',
  avatar_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled project',
  is_public boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  title text not null,
  audio_path text,
  is_public boolean not null default false,
  description text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  provider_customer_id text unique,
  provider_subscription_id text unique,
  status text not null default 'inactive',
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tracks enable row level security;
alter table public.memberships enable row level security;

create policy "Profiles are publicly readable" on public.profiles
for select using (true);
create policy "Users insert own profile" on public.profiles
for insert with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles
for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "Owners manage projects; public projects readable" on public.projects
for select using (owner_id = auth.uid() or is_public = true);
create policy "Owners create projects" on public.projects
for insert with check (owner_id = auth.uid());
create policy "Owners update projects" on public.projects
for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Owners delete projects" on public.projects
for delete using (owner_id = auth.uid());

create policy "Owners manage tracks; public tracks readable" on public.tracks
for select using (owner_id = auth.uid() or is_public = true);
create policy "Owners create tracks" on public.tracks
for insert with check (owner_id = auth.uid());
create policy "Owners update tracks" on public.tracks
for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Owners delete tracks" on public.tracks
for delete using (owner_id = auth.uid());

-- No client-side write policies for memberships.
-- A trusted server/webhook must update membership status after verified payment events.
create policy "Users read own membership" on public.memberships
for select using (user_id = auth.uid());
