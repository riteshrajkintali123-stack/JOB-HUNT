-- JobDuel — Supabase schema
-- Run this once in your Supabase project: SQL Editor -> New query -> paste -> Run

-- One row per job; the full job object lives in `data`.
create table if not exists public.jobs (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- One row per activity entry.
create table if not exists public.activity (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);

-- Shared settings (player names + weekly target) in a single row (key = 'shared').
create table if not exists public.settings (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- The app uses the public anon key without user accounts, so allow the anon
-- role full access. Anyone with your project URL + anon key can touch this
-- data — fine for a two-friend tracker, keep the key out of public repos.
alter table public.jobs enable row level security;
alter table public.activity enable row level security;
alter table public.settings enable row level security;

drop policy if exists "jobduel anon all" on public.jobs;
create policy "jobduel anon all" on public.jobs
  for all using (true) with check (true);

drop policy if exists "jobduel anon all" on public.activity;
create policy "jobduel anon all" on public.activity
  for all using (true) with check (true);

drop policy if exists "jobduel anon all" on public.settings;
create policy "jobduel anon all" on public.settings
  for all using (true) with check (true);

-- Live sync: broadcast row changes to connected clients.
alter publication supabase_realtime add table public.jobs;
alter publication supabase_realtime add table public.activity;
alter publication supabase_realtime add table public.settings;
