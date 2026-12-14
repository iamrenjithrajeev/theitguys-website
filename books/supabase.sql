-- Run once in Supabase > SQL Editor to switch on accounts for books.theitguys.online.
create table if not exists public.reader_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.reader_state enable row level security;

drop policy if exists "read own state" on public.reader_state;
drop policy if exists "insert own state" on public.reader_state;
drop policy if exists "update own state" on public.reader_state;
create policy "read own state"   on public.reader_state for select using (auth.uid() = user_id);
create policy "insert own state" on public.reader_state for insert with check (auth.uid() = user_id);
create policy "update own state" on public.reader_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
