-- Zero to AI Agent: progress sync table for YOUR free Supabase project.
-- Run once: Supabase dashboard → SQL Editor → New query → paste → Run.
--
-- One row per user holding the whole progress JSON. Row Level Security (RLS) means a
-- signed-in user can only ever read or write THEIR OWN row, even though the "anon" key
-- is public inside the website.

create table if not exists public.progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb        not null,
  updated_at timestamptz  not null default now()
);

alter table public.progress enable row level security;

drop policy if exists "read own progress"   on public.progress;
drop policy if exists "insert own progress" on public.progress;
drop policy if exists "update own progress" on public.progress;

create policy "read own progress"   on public.progress for select using (auth.uid() = user_id);
create policy "insert own progress" on public.progress for insert with check (auth.uid() = user_id);
create policy "update own progress" on public.progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
