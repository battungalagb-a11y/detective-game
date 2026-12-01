-- 006: Хэргийн газрын зураг дээр "Би хаана байсан бэ" тэмдэглэгээ.
-- Тоглогч бүр зураг дээр нэг өрөө сонгоно. Сонголт нь бүх утсанд шууд (Realtime) харагдана.
-- Supabase → SQL Editor дээр бүх текстийг хуулж "Run" дарна. (005-ын ДАРАА. Дахин ажиллуулсан ч гэмгүй.)
--
-- Тоглогчийн сонгосон өрөө бол тоглогчийн НИЙТЭД хэлж буй мэдүүлэг тул бүгдэд ил байна.
-- Хэргийн нууц, хариулт өгөгдлийн санд нэмэгдэхгүй.

-- 1) Шинэ багана: тоглогчийн тэмдэглэсэн өрөөний id (lib/maps.ts доторх id). null = тэмдэглээгүй.
alter table public.players add column if not exists map_room text;
grant select (map_room) on public.players to anon, authenticated;

-- 2) Тэмдэглэх / арилгах. Хөтөч хүснэгтэд шууд бичиж чадахгүй тул энэ функцээр дамжина.
--    p_valid: тухайн хэргийн зураг дээрх зөвшөөрөгдсөн өрөөнүүд (сервер дамжуулна).
create or replace function public.set_map_room(p_token text, p_room text, p_valid text[])
returns void language plpgsql security definer set search_path = public as $$
declare
  v_player players;
  v_status text;
begin
  select p.* into v_player from player_secrets s join players p on p.id = s.player_id
  where s.token = p_token for update of p;
  if not found then raise exception 'Та энэ өрөөнд нэгдээгүй байна'; end if;

  select r.status into v_status from rooms r where r.id = v_player.room_id;
  if v_status not in ('playing', 'voting') then raise exception 'Тоглоом эхлээгүй байна'; end if;

  if p_room is not null and not (p_room = any (coalesce(p_valid, '{}'))) then
    raise exception 'Ийм өрөө зураг дээр алга';
  end if;
  update players set map_room = p_room where id = v_player.id;
end $$;

revoke execute on function public.set_map_room(text, text, text[]) from public;
grant execute on function public.set_map_room(text, text, text[]) to anon, authenticated;
