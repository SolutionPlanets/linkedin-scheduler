-- =========================================================
-- LinkedIn Scheduler — Supabase schema
-- Run this once in the Supabase SQL editor.
-- Idempotent: uses `if not exists` and `or replace` where possible.
-- =========================================================

-- ---------------------------------------------------------
-- profiles: 1:1 with auth.users
-- ---------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  timezone text not null default 'UTC',                  -- IANA, e.g. 'Asia/Kolkata'
  preferred_frequency text not null default 'weekly',    -- 'daily' | '3x_week' | 'weekly'
  preferred_post_days int[] not null default '{2,4}',    -- 0=Sun..6=Sat
  preferred_post_time text not null default '09:00',     -- HH:MM in user TZ
  knowledge_base jsonb not null default '{}'::jsonb,
  -- knowledge_base shape:
  -- { industry, role, years_experience, expertise: string[],
  --   audience, voice_tone, goals: string[],
  --   topics_of_interest: string[], avoid: string[], sample_posts: string[] }
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- topics: Claude-suggested ideas
-- ---------------------------------------------------------
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  angle text,
  rationale text,
  status text not null default 'suggested',              -- 'suggested' | 'used' | 'dismissed'
  created_at timestamptz not null default now()
);
create index if not exists topics_user_status_idx
  on public.topics(user_id, status, created_at desc);

-- ---------------------------------------------------------
-- posts: generated post text + image
-- ---------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  body text not null,
  hashtags text[] not null default '{}',
  image_url text,
  image_prompt text,
  model_text text,
  model_image text,
  status text not null default 'draft',                  -- 'draft' | 'published'
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_user_status_idx
  on public.posts(user_id, status, created_at desc);

-- ---------------------------------------------------------
-- RLS: every table is per-user
-- ---------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.topics   enable row level security;
alter table public.posts    enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own topics" on public.topics;
create policy "own topics" on public.topics for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own posts" on public.posts;
create policy "own posts" on public.posts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------
-- Auto-create profile row on signup
-- ---------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------
-- Storage bucket for post images
-- ---------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

drop policy if exists "post-images public read" on storage.objects;
create policy "post-images public read" on storage.objects
  for select using (bucket_id = 'post-images');

drop policy if exists "post-images owner write" on storage.objects;
create policy "post-images owner write" on storage.objects
  for insert with check (bucket_id = 'post-images' and auth.role() = 'authenticated');

drop policy if exists "post-images owner update" on storage.objects;
create policy "post-images owner update" on storage.objects
  for update using (bucket_id = 'post-images' and auth.role() = 'authenticated');

drop policy if exists "post-images owner delete" on storage.objects;
create policy "post-images owner delete" on storage.objects
  for delete using (bucket_id = 'post-images' and auth.role() = 'authenticated');
