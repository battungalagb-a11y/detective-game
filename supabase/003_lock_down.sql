-- 003: Хөтчийн эрхийг хамгийн бага болгох.
-- Supabase → SQL Editor дээр бүх текстийг хуулж "Run" дарна.
--
-- Хөтөч (publishable түлхүүр = "anon" эрх) юу хийж ЧАДАХ вэ:
--   • rooms, players хүснэгтээс доор нэрлэсэн багануудыг унших (хостын дэлгэц, тоглогчдын жагсаалт)
--   • create_room / join_room / get_player / get_host_room / start_game функцуудыг дуудах
--     (функц бүр өөрөө нууц түлхүүрийг шалгана)
-- Юу хийж ЧАДАХГҮЙ вэ:
--   • ямар ч хүснэгтэд шууд бичих, засах, устгах
--   • нууц түлхүүрийн хүснэгтүүдийг (room_secrets, player_secrets) унших
--   • хэргийн агуулга, нууц мэдээлэл, хариулт — эдгээр өгөгдлийн санд огт байхгүй,
--     зөвхөн сервер дээрх cases/*.json файлд байна.

-- 1) Хүснэгтийн түвшний эрхийг бүрэн хасаад, унших багануудыг нэр заан зөвшөөрнө.
--    (Ирээдүйд нууц багана нэмэгдвэл автоматаар хаалттай байна.)
revoke all on public.rooms, public.players, public.room_secrets, public.player_secrets
  from anon, authenticated;

grant select (id, code, status, case_id, stage, min_players, max_players, created_at)
  on public.rooms to anon, authenticated;
grant select (id, room_id, name, character_id, joined_at)
  on public.players to anon, authenticated;

-- 2) RLS бүх хүснэгт дээр асаалттай. Зөвхөн "унших" дүрэм үлдэнэ.
alter table public.rooms          enable row level security;
alter table public.players        enable row level security;
alter table public.room_secrets   enable row level security;
alter table public.player_secrets enable row level security;

drop policy if exists "rooms create"  on public.rooms;
drop policy if exists "rooms update"  on public.rooms;
drop policy if exists "players join"  on public.players;

drop policy if exists "rooms read" on public.rooms;
create policy "rooms read" on public.rooms for select to anon, authenticated using (true);
drop policy if exists "players read" on public.players;
create policy "players read" on public.players for select to anon, authenticated using (true);
-- room_secrets, player_secrets: ямар ч дүрэм байхгүй = хэн ч хүрч чадахгүй

-- 3) Туслах функцийг хөтчөөс дуудах боломжгүй болгоно
revoke execute on function public.new_token() from public, anon, authenticated;

-- 4) Ирээдүйд шинэ хүснэгт, функц үүсэхэд хөтөчид автоматаар эрх өгөхгүй
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
