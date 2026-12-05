-- ============================================================================
-- DOOMSDAY: AVENGERS VS DOCTOR DOOM — SUPABASE DATABASE SCHEMA
-- فريق مبادرون × فريق ترياق
-- ============================================================================
-- الصق هذا الكود بالكامل داخل Supabase -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1) جدول إعدادات ومحتوى الفعالية (قصة، جدول، تحديات، فرق، أسئلة، أدمنية)
create table if not exists public.event_config (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2) جدول المسجلين في الفعالية
create table if not exists public.registrations (
  id text primary key,
  name text not null,
  email text not null,
  phone text not null,
  faction text not null check (faction in ('avengers', 'doom')),
  notes text default '',
  created_at timestamptz not null default now()
);

-- فهرس لتسريع عرض المسجلين بالأحدث أولاً
create index if not exists idx_registrations_created_at
  on public.registrations (created_at desc);

-- تفعيل Row Level Security (RLS)
alter table public.event_config enable row level security;
alter table public.registrations enable row level security;

-- منح الصلاحيات لدور anon و authenticated (مطلوبة مع مفاتيح sb_publishable)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.event_config to anon, authenticated;
grant select, insert, update, delete on table public.registrations to anon, authenticated;

-- سياسات الوصول (تسمح للموقع ولوحة التحكم بالقراءة والكتابة عبر مفتاح anon)
drop policy if exists "Allow public read event_config" on public.event_config;
create policy "Allow public read event_config"
  on public.event_config for select
  using (true);

drop policy if exists "Allow public upsert event_config" on public.event_config;
create policy "Allow public upsert event_config"
  on public.event_config for insert
  with check (true);

drop policy if exists "Allow public update event_config" on public.event_config;
create policy "Allow public update event_config"
  on public.event_config for update
  using (true)
  with check (true);

drop policy if exists "Allow public read registrations" on public.registrations;
create policy "Allow public read registrations"
  on public.registrations for select
  using (true);

drop policy if exists "Allow public insert registrations" on public.registrations;
create policy "Allow public insert registrations"
  on public.registrations for insert
  with check (true);

drop policy if exists "Allow public delete registrations" on public.registrations;
create policy "Allow public delete registrations"
  on public.registrations for delete
  using (true);
