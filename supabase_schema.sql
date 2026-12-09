-- Run this in Supabase Dashboard -> SQL Editor to create the EduPath tables

create table if not exists public.student_progress (
  user_id text primary key,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.student_progress enable row level security;

create policy "Allow anon read/write student_progress"
  on public.student_progress
  for all
  to anon, authenticated
  using (true)
  with check (true);
