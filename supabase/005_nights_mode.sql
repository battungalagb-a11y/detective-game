-- 005: Шөнийн горим (жишээ нь «Хэрэг №003. Улаан вагон»).
-- Өдөр бүр санал хураана. Олонхын сонгосон хүнийг түгжинэ. Буруу бол шөнө нэг тоглогч алагдаж сүнс болно.
-- Supabase → SQL Editor дээр бүх текстийг хуулж "Run" дарна. (004-ийн ДАРАА. Дахин ажиллуулсан ч гэмгүй.)
-- Энгийн (classic) хэргүүд өмнөх шигээ ажиллана.

-- 1) Шинэ баганууд
alter table public.rooms add column if not exists mode text not null default 'classic';
alter table public.rooms add column if not exists outcome text;
alter table public.rooms drop constraint if exists rooms_mode_check;
alter table public.rooms add constraint rooms_mode_check check (mode in ('classic', 'nights'));
alter table public.rooms drop constraint if exists rooms_outcome_check;
alter table public.rooms add constraint rooms_outcome_check check (outcome is null or outcome in ('caught', 'escaped'));

-- Хэзээ алагдсан (өдрийн дугаар), хэзээ түгжигдсэн, сүнс ямар сэжүүр үлдээсэн. Бүгд нийтэд ил мэдээлэл.
alter table public.players add column if not exists died_round int;
alter table public.players add column if not exists detained_round int;
alter table public.players add column if not exists ghost_clue text;

grant select (mode, outcome) on public.rooms to anon, authenticated;
grant select (died_round, detained_round, ghost_clue) on public.players to anon, authenticated;

-- Алуурчин, хохирогчийн дараалал. Хэн ч уншиж чадахгүй хүснэгтэд (room_secrets) хадгална.
alter table public.room_secrets add column if not exists culprit_id text;
alter table public.room_secrets add column if not exists victim_order text[];
alter table public.room_secrets add column if not exists stage_count int;

-- 2) Санал өдөр бүрээр (round). Энгийн хэрэгт round = 0.
alter table public.votes add column if not exists round int not null default 0;
alter table public.votes drop constraint if exists votes_pkey;
alter table public.votes add primary key (player_id, round);

-- 3) Өдөр бүрийн дүн: хэнийг түгжсэн, шөнө хэн алагдсан. Нийтэд ил.
create table if not exists public.rounds (
  room_id    uuid not null references public.rooms(id) on delete cascade,
  round      int  not null,
  accused_id text,               -- null = санал тэнцсэн, хэнийг ч түгжээгүй
  correct    boolean not null default false,
  victim_id  text,               -- энэ өдрийн дараах шөнө алагдсан дүр
  votes      int  not null default 0,
  created_at timestamptz not null default now(),
  primary key (room_id, round)
);
alter table public.rounds enable row level security;
revoke all on public.rounds from anon, authenticated;
grant select on public.rounds to anon, authenticated;
drop policy if exists "rounds read" on public.rounds;
create policy "rounds read" on public.rounds for select to anon, authenticated using (true);

-- 4) Шөнийн горимоор тоглоом эхлүүлэх.
--    p_required: заавал оногдох дүрүүд, p_optional: үлдсэн суудлыг дүүргэх дүрүүд (сервер хольсон).
create or replace function public.start_game_nights(
  p_code text, p_token text, p_required text[], p_optional text[],
  p_culprit text, p_victim_order text[], p_stage_count int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_room rooms;
  v_count int;
  v_chars text[];
begin
  select r.* into v_room from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token for update of r;
  if not found then raise exception 'Хостын эрх алга'; end if;
  if v_room.status <> 'lobby' then raise exception 'Тоглоом аль хэдийн эхэлсэн байна'; end if;

  select count(*) into v_count from players where room_id = v_room.id;
  if v_count < greatest(v_room.min_players, coalesce(array_length(p_required, 1), 0)) then
    raise exception 'Дор хаяж % тоглогч хэрэгтэй', greatest(v_room.min_players, coalesce(array_length(p_required, 1), 0));
  end if;
  v_chars := coalesce(p_required, '{}') || coalesce(p_optional, '{}');
  if v_count > coalesce(array_length(v_chars, 1), 0) then raise exception 'Дүр хүрэлцэхгүй байна'; end if;
  v_chars := v_chars[1:v_count];

  -- Сонгогдсон дүрүүдийг санамсаргүй холиод тоглогчдод онооно
  update players pl
     set character_id = c.x, died_round = null, detained_round = null, ghost_clue = null, has_voted = false
    from (select id, row_number() over (order by joined_at, id) as rn from players where room_id = v_room.id) p
    join (select x, row_number() over (order by gen_random_uuid()) as rn from unnest(v_chars) as x) c on c.rn = p.rn
   where pl.id = p.id;

  update room_secrets
     set culprit_id = p_culprit, victim_order = p_victim_order, stage_count = p_stage_count
   where room_id = v_room.id;
  update rooms set status = 'playing', stage = 0, mode = 'nights', outcome = null, timer_ends_at = null
   where id = v_room.id;
end $$;

-- 5) Өдрийн санал хураалтыг дүгнэх (дотоод функц, хөтөч дуудаж чадахгүй)
create or replace function public.resolve_round(p_room_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_room rooms;
  v_sec room_secrets;
  v_total int;
  v_top text;
  v_top_n int;
  v_second_n int;
  v_victim text;
begin
  select * into v_room from rooms where id = p_room_id for update;
  if not found or v_room.status <> 'voting' or v_room.mode <> 'nights' then return; end if;
  select * into v_sec from room_secrets where room_id = p_room_id;

  select count(*) into v_total from votes where room_id = p_room_id and round = v_room.stage;
  select t.suspect_id, t.n into v_top, v_top_n
    from (select suspect_id, count(*) as n from votes
          where room_id = p_room_id and round = v_room.stage group by suspect_id) t
   order by t.n desc limit 1;
  select t.n into v_second_n
    from (select suspect_id, count(*) as n from votes
          where room_id = p_room_id and round = v_room.stage group by suspect_id) t
   order by t.n desc offset 1 limit 1;
  if v_top_n is null or v_second_n = v_top_n then v_top := null; end if;  -- тэнцвэл хэнийг ч түгжихгүй

  -- Зөв таасан: бүгд хожно
  if v_top is not null and v_top = v_sec.culprit_id then
    insert into rounds (room_id, round, accused_id, correct, votes)
    values (p_room_id, v_room.stage, v_top, true, v_total);
    update rooms set status = 'finished', outcome = 'caught', timer_ends_at = null where id = p_room_id;
    return;
  end if;

  if v_top is not null then
    update players set detained_round = v_room.stage where room_id = p_room_id and character_id = v_top;
  end if;

  -- Сүүлийн өдөр буруу таасан: алуурчин зугтана
  if v_room.stage + 1 >= coalesce(v_sec.stage_count, 1) then
    insert into rounds (room_id, round, accused_id, correct, votes)
    values (p_room_id, v_room.stage, v_top, false, v_total);
    update rooms set status = 'finished', outcome = 'escaped', timer_ends_at = null where id = p_room_id;
    return;
  end if;

  -- Шөнө: дарааллын эхний амьд, энэ шөнө түгжигдээгүй хүн алагдана
  select o.x into v_victim
    from unnest(v_sec.victim_order) with ordinality as o(x, i)
   where exists (select 1 from players p where p.room_id = p_room_id and p.character_id = o.x
                 and p.died_round is null and p.character_id is distinct from v_top)
   order by o.i limit 1;
  if v_victim is null then
    select p.character_id into v_victim from players p
     where p.room_id = p_room_id and p.died_round is null
       and p.character_id is distinct from v_sec.culprit_id and p.character_id is distinct from v_top
     order by p.joined_at limit 1;
  end if;
  if v_victim is not null then
    update players set died_round = v_room.stage + 1 where room_id = p_room_id and character_id = v_victim;
  end if;

  insert into rounds (room_id, round, accused_id, correct, victim_id, votes)
  values (p_room_id, v_room.stage, v_top, false, v_victim, v_total);
  update players set has_voted = false where room_id = p_room_id;
  update rooms set status = 'playing', stage = stage + 1, timer_ends_at = null where id = p_room_id;
end $$;

-- 6) Хост: шат ахиулах. Шөнийн горимд өдөр бүрийн төгсгөлд санал хураалт эхэлнэ.
create or replace function public.advance_stage(p_code text, p_token text, p_stage_count int)
returns void language plpgsql security definer set search_path = public as $$
declare v_room rooms;
begin
  select r.* into v_room from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token for update of r;
  if not found then raise exception 'Хостын эрх алга'; end if;
  if v_room.status <> 'playing' then raise exception 'Тоглоом шатны үе дээр биш байна'; end if;

  if v_room.mode = 'nights' then
    update players set has_voted = false where room_id = v_room.id;
    update rooms set status = 'voting', timer_ends_at = null where id = v_room.id;
  elsif v_room.stage + 1 < p_stage_count then
    update rooms set stage = stage + 1, timer_ends_at = null where id = v_room.id;
  else
    update rooms set status = 'voting', timer_ends_at = null where id = v_room.id;
  end if;
end $$;

-- 7) Тоглогч: нууц санал. Шөнийн горимд сүнс санал өгөхгүй, зөвхөн амьд, түгжигдээгүй хүнийг сонгоно.
create or replace function public.cast_vote(p_token text, p_suspect text, p_valid text[])
returns json language plpgsql security definer set search_path = public as $$
declare
  v_player players;
  v_room rooms;
  v_round int := 0;
  v_voted int;
  v_total int;
begin
  select p.* into v_player from player_secrets s join players p on p.id = s.player_id
  where s.token = p_token;
  if not found then raise exception 'Та энэ өрөөнд нэгдээгүй байна'; end if;

  select * into v_room from rooms where id = v_player.room_id for update;
  if v_room.status <> 'voting' then raise exception 'Санал хураалт явагдаагүй байна'; end if;

  if v_room.mode = 'nights' then
    if v_player.died_round is not null then raise exception 'Сүнс санал өгөхгүй'; end if;
    if p_suspect is null or not exists (
      select 1 from players where room_id = v_room.id and character_id = p_suspect
        and died_round is null and detained_round is null) then
      raise exception 'Буруу сонголт';
    end if;
    v_round := v_room.stage;
  elsif p_suspect is null or not (p_suspect = any (p_valid)) then
    raise exception 'Буруу сонголт';
  end if;

  insert into votes (player_id, room_id, suspect_id, round) values (v_player.id, v_room.id, p_suspect, v_round)
  on conflict (player_id, round) do update set suspect_id = excluded.suspect_id, created_at = now();
  update players set has_voted = true where id = v_player.id;

  select count(*) into v_voted from votes where room_id = v_room.id and round = v_round;
  select count(*) into v_total from players
   where room_id = v_room.id and (v_room.mode <> 'nights' or died_round is null);
  if v_voted >= v_total then
    if v_room.mode = 'nights' then
      perform public.resolve_round(v_room.id);
    else
      update rooms set status = 'finished' where id = v_room.id;
    end if;
  end if;
  return json_build_object('voted', v_voted, 'total', v_total);
end $$;

-- 8) Хост: санал хураалтыг хаах (шөнийн горимд өгсөн саналаар дүгнэнэ)
create or replace function public.finish_voting(p_code text, p_token text)
returns void language plpgsql security definer set search_path = public as $$
declare v_room rooms;
begin
  select r.* into v_room from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token for update of r;
  if not found then raise exception 'Хостын эрх алга'; end if;
  if v_room.status <> 'voting' then raise exception 'Санал хураалт явагдаагүй байна'; end if;
  if v_room.mode = 'nights' then
    perform public.resolve_round(v_room.id);
  else
    update rooms set status = 'finished' where id = v_room.id;
  end if;
end $$;

-- 9) Сүнс: нэг удаа сэжүүр үлдээх
create or replace function public.leave_ghost_clue(p_token text, p_clue text, p_valid text[])
returns void language plpgsql security definer set search_path = public as $$
declare v_player players;
begin
  select p.* into v_player from player_secrets s join players p on p.id = s.player_id
  where s.token = p_token for update of p;
  if not found then raise exception 'Та энэ өрөөнд нэгдээгүй байна'; end if;
  if v_player.died_round is null then raise exception 'Зөвхөн сүнс сэжүүр үлдээнэ'; end if;
  if v_player.ghost_clue is not null then raise exception 'Та сэжүүрээ аль хэдийн үлдээсэн'; end if;
  if p_clue is null or not (p_clue = any (p_valid)) then raise exception 'Буруу сонголт'; end if;
  update players set ghost_clue = p_clue where id = v_player.id;
end $$;

-- 10) Тоглогч, хостыг таних функцууд (шинэ талбарууд нэмэгдсэн)
create or replace function public.get_player(p_token text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'playerId', p.id, 'name', p.name, 'characterId', p.character_id,
    'roomId', r.id, 'code', r.code, 'status', r.status, 'stage', r.stage, 'caseId', r.case_id,
    'timerEndsAt', r.timer_ends_at, 'hasVoted', p.has_voted, 'mode', r.mode,
    'diedRound', p.died_round, 'detainedRound', p.detained_round, 'ghostClue', p.ghost_clue,
    'myVote', (select v.suspect_id from votes v
               where v.player_id = p.id and v.round = case when r.mode = 'nights' then r.stage else 0 end))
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
    'timerEndsAt', r.timer_ends_at, 'mode', r.mode)
  from rooms r join room_secrets s on s.room_id = r.id
  where r.code = upper(btrim(p_code)) and s.host_token = p_token
$$;

-- 11) Дүн: ЗӨВХӨН тоглоом дууссаны дараа. Хэн хэнд өгсөн нь нууц хэвээр (зөвхөн тоо, сүүлийн өдрийнх).
create or replace function public.get_results(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'caseId', r.case_id,
    'mode', r.mode,
    'outcome', r.outcome,
    'tally', coalesce((
      select json_agg(json_build_object('suspectId', t.suspect_id, 'votes', t.n) order by t.n desc)
      from (select suspect_id, count(*) as n from votes
            where room_id = r.id
              and round = (select coalesce(max(v2.round), 0) from votes v2 where v2.room_id = r.id)
            group by suspect_id) t
    ), '[]'::json),
    'rounds', coalesce((
      select json_agg(json_build_object('round', x.round, 'accusedId', x.accused_id, 'correct', x.correct,
                                        'victimId', x.victim_id, 'votes', x.votes) order by x.round)
      from rounds x where x.room_id = r.id
    ), '[]'::json),
    'cast', coalesce((
      select json_agg(json_build_object('name', p.name, 'characterId', p.character_id, 'diedRound', p.died_round)
                      order by p.joined_at)
      from players p where p.room_id = r.id
    ), '[]'::json))
  from rooms r
  where r.code = upper(btrim(p_code)) and r.status = 'finished'
$$;

-- 12) Эрх
revoke execute on function public.resolve_round(uuid) from public, anon, authenticated;
revoke execute on function
  public.start_game_nights(text, text, text[], text[], text, text[], int),
  public.leave_ghost_clue(text, text, text[]),
  public.get_player(text), public.get_host_room(text, text), public.advance_stage(text, text, int),
  public.cast_vote(text, text, text[]), public.finish_voting(text, text), public.get_results(text)
  from public;
grant execute on function
  public.start_game_nights(text, text, text[], text[], text, text[], int),
  public.leave_ghost_clue(text, text, text[]),
  public.get_player(text), public.get_host_room(text, text), public.advance_stage(text, text, int),
  public.cast_vote(text, text, text[]), public.finish_voting(text, text), public.get_results(text)
  to anon, authenticated;
