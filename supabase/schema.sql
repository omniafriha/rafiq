-- Rafiq (رفيق) database schema for Supabase (Postgres).
-- Not connected yet: the app stores data on the phone first. Run this in the Supabase SQL editor
-- once an account is connected. Every private table has Row Level Security: a user sees only her own rows.

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  created_at timestamptz default now()
);

create table if not exists user_preferences (
  user_id uuid primary key references auth.users on delete cascade,
  theme text not null default 'galaxy',
  mode text not null default 'auto',
  language text not null default 'ar',
  carry_forward boolean not null default true,
  hijri_offset int not null default 0,
  quran_font int not null default 26,
  dashboard jsonb not null default '{}'::jsonb,
  reminders jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists prayer_times_preferences (
  user_id uuid primary key references auth.users on delete cascade,
  lat double precision not null, lng double precision not null, city text,
  method text not null default 'Egyptian', asr text not null default 'shafi',
  adjust jsonb not null default '{}'::jsonb,
  timezone text not null default 'Africa/Cairo'
);

create table if not exists daily_reading_goals (
  id bigserial primary key,
  user_id uuid not null references auth.users on delete cascade,
  from_date date not null, pages int not null check (pages > 0),
  unique (user_id, from_date)
);

create table if not exists quran_reading_sessions (
  id text primary key,
  user_id uuid not null references auth.users on delete cascade,
  day date not null, pages int not null check (pages > 0),
  mushaf_page int check (mushaf_page between 1 and 604),
  source text not null check (source in ('app','manual')),
  created_at timestamptz default now()
);
-- reading_balances is derived (computed from sessions + goals), kept as a view so it can never drift.
create or replace view reading_balances as
  select user_id, day, sum(pages) as actual_pages from quran_reading_sessions group by user_id, day;

create table if not exists prayer_records (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  prayer text not null check (prayer in ('fajr','dhuhr','asr','maghrib','isha')),
  status text not null check (status in ('green','orange','red')),
  updated_at timestamptz default now(),
  primary key (user_id, day, prayer)
);

create table if not exists adhkar_records (
  user_id uuid not null references auth.users on delete cascade,
  day date not null, dhikr_id text not null, count int not null default 0,
  primary key (user_id, day, dhikr_id)
);

create table if not exists worship_records (       -- night prayer: qiyam, tahajjud, witr
  user_id uuid not null references auth.users on delete cascade,
  day date not null, qiyam boolean, tahajjud boolean, witr boolean, rakaat int, note text,
  primary key (user_id, day)
);

create table if not exists fasting_records (
  user_id uuid not null references auth.users on delete cascade,
  day date not null, kind text, note text,
  primary key (user_id, day)
);

create table if not exists bookmarks (
  user_id uuid not null references auth.users on delete cascade,
  page int not null check (page between 1 and 604), created_at timestamptz default now(),
  primary key (user_id, page)
);

create table if not exists saved_verses (
  user_id uuid not null references auth.users on delete cascade,
  surah int not null, ayah int not null, page int, note text, created_at timestamptz default now(),
  primary key (user_id, surah, ayah)
);

create table if not exists reflections (
  id bigserial primary key, user_id uuid not null references auth.users on delete cascade,
  surah int, ayah int, body text not null, created_at timestamptz default now()
);

create table if not exists notifications (
  id bigserial primary key, user_id uuid not null references auth.users on delete cascade,
  kind text not null, schedule jsonb not null, enabled boolean default true,
  push_subscription jsonb
);

create table if not exists learning_history (
  user_id uuid not null references auth.users on delete cascade,
  card_id text not null, learned_at timestamptz default now(), bookmarked boolean default false,
  primary key (user_id, card_id)
);

create table if not exists ai_conversations (
  id bigserial primary key, user_id uuid not null references auth.users on delete cascade,
  question text not null, answer text, sources jsonb, created_at timestamptz default now()
);

-- Shared, read-only content (anyone signed in can read; only the service role writes).
create table if not exists source_references (
  id text primary key, title text not null, author text, book text, volume text, page text, url text
);
create table if not exists stories (
  id text primary key, prophet text not null, body jsonb not null, reference_ids text[] not null
);

-- Row Level Security
do $$
declare t text;
begin
  foreach t in array array['user_preferences','prayer_times_preferences','daily_reading_goals','quran_reading_sessions',
    'prayer_records','adhkar_records','worship_records','fasting_records','bookmarks','saved_verses','reflections',
    'notifications','learning_history','ai_conversations']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists own_rows on %I', t);
    execute format('create policy own_rows on %I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

alter table profiles enable row level security;
drop policy if exists own_profile on profiles;
create policy own_profile on profiles for all using (auth.uid() = id) with check (auth.uid() = id);

alter table source_references enable row level security;
alter table stories enable row level security;
drop policy if exists read_all on source_references;
create policy read_all on source_references for select using (auth.role() = 'authenticated');
drop policy if exists read_all on stories;
create policy read_all on stories for select using (auth.role() = 'authenticated');
