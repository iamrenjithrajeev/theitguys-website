-- Accounts for books.theitguys.online. Already applied to the "and-then-stories" Supabase project
-- (migration "books_reader_state"). Safe to run again.
-- Each reader gets one row holding their progress, bookmarks, finished chapters, reading days and settings.
create table if not exists public.reader_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.reader_state enable row level security;
drop policy if exists "read own state" on public.reader_state;
drop policy if exists "insert own state" on public.reader_state;
drop policy if exists "update own state" on public.reader_state;
drop policy if exists "delete own state" on public.reader_state;
create policy "read own state"   on public.reader_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own state" on public.reader_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own state" on public.reader_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own state" on public.reader_state for delete to authenticated using ((select auth.uid()) = user_id);
