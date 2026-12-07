-- نفّذ هذا الكود في Supabase -> SQL Editor -> Run لتفعيل لوحة المتصدرين وجواز البوثات أونلاين

create table if not exists public.players (
  id text primary key,
  name text not null,
  faction text not null check (faction in ('avengers', 'doom')),
  points integer not null default 0,
  visited_booths jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_players_points
  on public.players (points desc);

alter table public.players enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.players to anon, authenticated;

drop policy if exists "Allow public read players" on public.players;
create policy "Allow public read players"
  on public.players for select using (true);

drop policy if exists "Allow public insert players" on public.players;
create policy "Allow public insert players"
  on public.players for insert with check (true);

drop policy if exists "Allow public update players" on public.players;
create policy "Allow public update players"
  on public.players for update using (true) with check (true);

drop policy if exists "Allow public delete players" on public.players;
create policy "Allow public delete players"
  on public.players for delete using (true);
