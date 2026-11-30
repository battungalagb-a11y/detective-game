-- 002: Хэрэг сонгох, нууц түлхүүрээр тоглогч/хостыг таних, дүр оноох.
-- Supabase → SQL Editor дээр энэ бүх текстийг хуулж "Run" дарна.
-- (001-ийг өмнө нь ажиллуулсан бол дахин ажиллуулах шаардлагагүй.)

-- 1) Шинэ баганууд
alter table public.rooms   add column if not exists case_id     text;
alter table public.rooms   add column if not exists stage       int not null default 0;
alter table public.rooms   add column if not exists min_players int not null default 1;
alter table public.rooms   add column if not exists max_players int not null default 20;
alter table public.players add column if not exists character_id text;

-- Хэрэггүй болсон туршилтын өрөөнүүдийг цэвэрлэнэ (хэрэг сонгоогүй өрөөнүүд)
delete from public.rooms where case_id is null;

-- Нэг өрөөнд ижил нэртэй хоёр хүн байхгүй
create unique index if not exists players_room_name_uq on public.players (room_id, lower(name));

-- 2) Нууц түлхүүрүүд — хэн ч шууд уншиж чадахгүй (дүрэм огт өгөхгүй)
create table if not exists public.room_secrets (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  host_token text not null unique
);
create table if not exists public.player_secrets (
  player_id uuid primary key references public.players(id) on delete cascade,
  token text not null unique
);
alter table public.room_secrets   enable row level security;
alter table public.player_secrets enable row level security;
revoke all on public.room_secrets, public.player_secrets from anon, authenticated;

-- 3) Хөтчөөс шууд бичихийг хаана. Одоо бүх өөрчлөлт доорх функцээр л орно.
drop policy if exists "rooms create" on public.rooms;
drop policy if exists "rooms update" on public.rooms;
drop policy if exists "players join" on public.players;

-- 4) Функцууд
create or replace function public.new_token() returns text
language sql volatile as $$
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
$$;

-- Өрөө нээх: 4 үсэгтэй давхардахгүй код + хостын нууц түлхүүр
create or replace function public.create_room(p_case_id text, p_min int, p_max int)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_room_id uuid;
  v_token text := public.new_token();
begin
  if p_case_id is null or p_case_id !~ '^[a-z0-9_-]+$' then
    raise exception 'Хэрэг буруу байна';
  end if;
  -- 1 хоногоос хуучин өрөөг устгаж, кодыг нь чөлөөлнө
  delete from rooms where created_at < now() - interval '1 day';

  for attempt in 1..30 loop
    v_code := '';
    for i in 1..4 loop
      v_code := v_code || substr('ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 24)::int, 1);
    end loop;
    begin
      insert into rooms (code, case_id, min_players, max_players)
      values (v_code, p_case_id, p_min, p_max)
      returning id into v_room_id;
      exit;
    exception when unique_violation then
      v_room_id := null;
    end;
  end loop;
  if v_room_id is null then raise exception 'Өрөөний код үүсгэж чадсангүй. Дахин оролдоно уу'; end if;

  insert into room_secrets (room_id, host_token) values (v_room_id, v_token);
  return json_build_object('code', v_code, 'hostToken', v_token);
end $$;

-- Тоглогч нэгдэх: нэр шалгаж, тоглогчийн нууц түлхүүр буцаана
create or replace function public.join_room(p_code text, p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_room rooms;
  v_name text := btrim(coalesce(p_name, ''));
  v_player_id uuid;
  v_token text := public.new_token();
  v_count int;
begin
  select * into v_room from rooms where code = upper(btrim(p_code)) for update;
  if not found then raise exception 'Ийм кодтой өрөө олдсонгүй'; end if;
  if v_room.status <> 'lobby' then raise exception 'Тоглоом аль хэдийн эхэлсэн байна'; end if;
  if char_length(v_name) < 1 or char_length(v_name) > 20 then
    raise exception 'Нэр 1-20 тэмдэгт байх ёстой';
  end if;
  select count(*) into v_count from players where room_id = v_room.id;
  if v_count >= v_room.max_players then
    raise exception 'Өрөө дүүрсэн байна (% хүртэл тоглогч)', v_room.max_players;
  end if;
  if exists (select 1 from players where room_id = v_room.id and lower(name) = lower(v_name)) then
    raise exception 'Энэ нэрийг өөр хүн авсан байна. Өөр нэр сонгоно уу';
  end if;

  insert into players (room_id, name) values (v_room.id, v_name) returning id into v_player_id;
  insert into player_secrets (player_id, token) values (v_player_id, v_token);
  return json_build_object('playerId', v_player_id, 'token', v_token);
end $$;

-- Түлхүүрээр тоглогчийг таних (утас унтраад ассан ч ижил хүн, ижил дүр)
create or replace function public.get_player(p_token text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'playerId', p.id, 'name', p.name, 'characterId', p.character_id,
    'roomId', r.id, 'code', r.code, 'status', r.status, 'stage', r.stage, 'caseId', r.case_id)
  from player_secrets s
  join players p on p.id = s.player_id
  join rooms r on r.id = p.room_id
  where s.token = p_token
$$;

-- Хостын түлхүүрийг шалгаж өрөөний мэдээлэл буцаана
create or replace function public.get_host_room(p_code text, p_token text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'roomId', r.id, 'code', r.code, 'status', r.status, 'stage', r.stage,
    'caseId', r.case_id, 'minPlayers', r.min_players, 'maxPlayers', r.max_players)
  from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token
$$;

-- Тоглоом эхлүүлэх: тоглогч бүрт дүр оноож, төлөвийг "playing" болгоно
create or replace function public.start_game(p_code text, p_token text, p_characters text[])
returns void language plpgsql security definer set search_path = public as $$
declare
  v_room rooms;
  v_count int;
begin
  select r.* into v_room from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token
  for update of r;
  if not found then raise exception 'Хостын эрх алга'; end if;
  if v_room.status <> 'lobby' then raise exception 'Тоглоом аль хэдийн эхэлсэн байна'; end if;

  select count(*) into v_count from players where room_id = v_room.id;
  if v_count < v_room.min_players then
    raise exception 'Дор хаяж % тоглогч хэрэгтэй', v_room.min_players;
  end if;
  if v_count > coalesce(array_length(p_characters, 1), 0) then
    raise exception 'Дүр хүрэлцэхгүй байна';
  end if;

  update players p set character_id = p_characters[x.rn]
  from (select id, row_number() over (order by joined_at, id) as rn
        from players where room_id = v_room.id) x
  where p.id = x.id;

  update rooms set status = 'playing', stage = 0 where id = v_room.id;
end $$;

revoke execute on function public.create_room(text, int, int), public.join_room(text, text),
  public.get_player(text), public.get_host_room(text, text), public.start_game(text, text, text[])
  from public;
grant execute on function public.create_room(text, int, int), public.join_room(text, text),
  public.get_player(text), public.get_host_room(text, text), public.start_game(text, text, text[])
  to anon, authenticated;
