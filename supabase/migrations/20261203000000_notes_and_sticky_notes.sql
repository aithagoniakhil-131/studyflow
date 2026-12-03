-- Migration: Notes & Sticky Notes tables for StudyFlow
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default 'Untitled Note',
  subject text not null default 'General',
  tags text[] not null default '{}',
  pinned boolean not null default false,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sticky_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default 'Quick Note',
  content text not null default '',
  color text not null default 'amber',
  subject text not null default 'General',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notes enable row level security;
alter table public.sticky_notes enable row level security;

create policy "Users manage own notes" on public.notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own sticky_notes" on public.sticky_notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
