-- Энэ бүх текстийг Supabase → SQL Editor дээр хуулж тавиад "Run" дарна.

-- 1) Өрөөнүүд
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'lobby' check (status in ('lobby','playing','finished')),
  created_at timestamptz not null default now()
);

-- 2) Тоглогчид (өрөө устахад тоглогчид нь хамт устна)
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  joined_at timestamptz not null default now()
);
create index if not exists players_room_idx on public.players(room_id);

-- 3) Хамгаалалт (RLS). Одоогоор хэн ч унших, нэгдэх боломжтой — эхлэлд хангалттай.
--    Дараа нь хостын эрхийг чангатгана.
alter table public.rooms enable row level security;
alter table public.players enable row level security;

drop policy if exists "rooms read" on public.rooms;
drop policy if exists "rooms create" on public.rooms;
drop policy if exists "rooms update" on public.rooms;
drop policy if exists "players read" on public.players;
drop policy if exists "players join" on public.players;

create policy "rooms read"   on public.rooms   for select using (true);
create policy "rooms create" on public.rooms   for insert with check (true);
create policy "rooms update" on public.rooms   for update using (true);
create policy "players read" on public.players for select using (true);
create policy "players join" on public.players for insert with check (true);

-- 4) Шууд шинэчлэл (Realtime) асаах — хүн орох бүрт дэлгэц өөрөө шинэчлэгдэнэ
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.players;
