-- 004: Шат удирдах, цаг хэмжигч, нууц санал хураалт, тайлал.
-- Supabase → SQL Editor дээр бүх текстийг хуулж "Run" дарна. (003-ын ДАРАА)

-- 1) Шинэ төлөв: lobby → playing → voting → finished
alter table public.rooms drop constraint if exists rooms_status_check;
alter table public.rooms add constraint rooms_status_check
  check (status in ('lobby', 'playing', 'voting', 'finished'));

-- Хэлэлцүүлгийн цаг хэмжигч (хэзээ дуусах вэ)
alter table public.rooms   add column if not exists timer_ends_at timestamptz;
-- Санал өгсөн эсэх (ХЭНД өгсөн нь биш — тэр нууц)
alter table public.players add column if not exists has_voted boolean not null default false;

grant select (timer_ends_at) on public.rooms   to anon, authenticated;
grant select (has_voted)     on public.players to anon, authenticated;

-- 2) Саналууд — хөтөч огт уншиж чадахгүй (дүрэм, эрх байхгүй)
create table if not exists public.votes (
  player_id  uuid primary key references public.players(id) on delete cascade,
  room_id    uuid not null references public.rooms(id) on delete cascade,
  suspect_id text not null,
  created_at timestamptz not null default now()
);
alter table public.votes enable row level security;
revoke all on public.votes from anon, authenticated;

-- 3) Тоглогчийг таних функцийг шинэчилнэ (өөрийн санал, цаг хэмжигч нэмэгдсэн)
create or replace function public.get_player(p_token text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'playerId', p.id, 'name', p.name, 'characterId', p.character_id,
    'roomId', r.id, 'code', r.code, 'status', r.status, 'stage', r.stage, 'caseId', r.case_id,
    'timerEndsAt', r.timer_ends_at, 'hasVoted', p.has_voted,
    'myVote', (select v.suspect_id from votes v where v.player_id = p.id))
  from player_secrets s
  join players p on p.id = s.player_id
  join rooms r on r.id = p.room_id
  where s.token = p_token
$$;

create or replace function public.get_host_room(p_code text, p_token text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'roomId', r.id, 'code', r.code, 'status', r.status, 'stage', r.stage,
    'caseId', r.case_id, 'minPlayers', r.min_players, 'maxPlayers', r.max_players,
    'timerEndsAt', r.timer_ends_at)
  from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token
$$;

-- 4) Хост: дараагийн шат руу (сүүлийн шатны дараа санал хураалт эхэлнэ)
create or replace function public.advance_stage(p_code text, p_token text, p_stage_count int)
returns void language plpgsql security definer set search_path = public as $$
declare v_room rooms;
begin
  select r.* into v_room from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token for update of r;
  if not found then raise exception 'Хостын эрх алга'; end if;
  if v_room.status <> 'playing' then raise exception 'Тоглоом шатны үе дээр биш байна'; end if;

  if v_room.stage + 1 < p_stage_count then
    update rooms set stage = stage + 1, timer_ends_at = null where id = v_room.id;
  else
    update rooms set status = 'voting', timer_ends_at = null where id = v_room.id;
  end if;
end $$;

-- 5) Хост: цаг хэмжигч эхлүүлэх / зогсоох (0 = зогсоох)
create or replace function public.set_timer(p_code text, p_token text, p_seconds int)
returns void language plpgsql security definer set search_path = public as $$
declare v_room_id uuid;
begin
  select r.id into v_room_id from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token;
  if not found then raise exception 'Хостын эрх алга'; end if;
  if p_seconds is null or p_seconds < 0 or p_seconds > 7200 then
    raise exception 'Цаг 0-120 минутын хооронд байна';
  end if;
  update rooms
     set timer_ends_at = case when p_seconds = 0 then null else now() + make_interval(secs => p_seconds) end
   where id = v_room_id;
end $$;

-- 6) Тоглогч: нууц санал өгөх. Бүгд өгмөгц тоглоом автоматаар дуусна.
create or replace function public.cast_vote(p_token text, p_suspect text, p_valid text[])
returns json language plpgsql security definer set search_path = public as $$
declare
  v_player players;
  v_room rooms;
  v_voted int;
  v_total int;
begin
  select p.* into v_player from player_secrets s join players p on p.id = s.player_id
  where s.token = p_token;
  if not found then raise exception 'Та энэ өрөөнд нэгдээгүй байна'; end if;

  select * into v_room from rooms where id = v_player.room_id for update;
  if v_room.status <> 'voting' then raise exception 'Санал хураалт явагдаагүй байна'; end if;
  if p_suspect is null or not (p_suspect = any (p_valid)) then raise exception 'Буруу сонголт'; end if;

  insert into votes (player_id, room_id, suspect_id) values (v_player.id, v_room.id, p_suspect)
  on conflict (player_id) do update set suspect_id = excluded.suspect_id, created_at = now();
  update players set has_voted = true where id = v_player.id;

  select count(*) into v_voted from votes where room_id = v_room.id;
  select count(*) into v_total from players where room_id = v_room.id;
  if v_voted >= v_total then
    update rooms set status = 'finished' where id = v_room.id;
  end if;
  return json_build_object('voted', v_voted, 'total', v_total);
end $$;

-- 7) Хост: хэн нэгэн санал өгөхгүй удвал санал хураалтыг хаах
create or replace function public.finish_voting(p_code text, p_token text)
returns void language plpgsql security definer set search_path = public as $$
declare v_room rooms;
begin
  select r.* into v_room from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token for update of r;
  if not found then raise exception 'Хостын эрх алга'; end if;
  if v_room.status <> 'voting' then raise exception 'Санал хураалт явагдаагүй байна'; end if;
  update rooms set status = 'finished' where id = v_room.id;
end $$;

-- 8) Дүн — ЗӨВХӨН тоглоом дууссаны дараа. Хэн хэнд өгсөн нь нууц хэвээр (зөвхөн тоо).
create or replace function public.get_results(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'caseId', r.case_id,
    'tally', coalesce((
      select json_agg(json_build_object('suspectId', t.suspect_id, 'votes', t.n) order by t.n desc)
      from (select suspect_id, count(*) as n from votes where room_id = r.id group by suspect_id) t
    ), '[]'::json),
    'cast', coalesce((
      select json_agg(json_build_object('name', p.name, 'characterId', p.character_id) order by p.joined_at)
      from players p where p.room_id = r.id
    ), '[]'::json))
  from rooms r
  where r.code = upper(btrim(p_code)) and r.status = 'finished'
$$;

-- 9) Эрх: зөвхөн функцуудыг дуудах
revoke execute on function
  public.get_player(text), public.get_host_room(text, text),
  public.advance_stage(text, text, int), public.set_timer(text, text, int),
  public.cast_vote(text, text, text[]), public.finish_voting(text, text), public.get_results(text)
  from public;
grant execute on function
  public.get_player(text), public.get_host_room(text, text),
  public.advance_stage(text, text, int), public.set_timer(text, text, int),
  public.cast_vote(text, text, text[]), public.finish_voting(text, text), public.get_results(text)
  to anon, authenticated;
