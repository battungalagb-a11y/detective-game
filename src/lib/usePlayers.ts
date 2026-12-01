"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import type { Player } from "@/lib/room";

// Утас унтраад асах, интернэт тасраад сэргэх үед дахин ачаалах
export function useOnResume(fn: () => void) {
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && fn();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", fn);
    window.addEventListener("pageshow", fn);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", fn);
      window.removeEventListener("pageshow", fn);
    };
  }, [fn]);
}

// Өрөөнд байгаа тоглогчдыг ачаалаад, шинэ хүн орох бүрт шууд шинэчилнэ (Realtime)
export function usePlayers(roomId: string | null) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!roomId) return;
    const supabase = getSupabase();
    let active = true;

    const load = async () => {
      const cols = "id, room_id, name, character_id, has_voted, joined_at";
      const query = (select: string) => supabase.from("players").select(select).eq("room_id", roomId).order("joined_at");
      let { data, error } = await query(`${cols}, died_round, detained_round, map_room`);
      // supabase/006, 005 ажиллаагүй бол шинэ баганагүйгээр уншина
      if (error) ({ data, error } = await query(`${cols}, died_round, detained_round`));
      if (error) ({ data, error } = await query(cols));
      if (active && data) setPlayers(data as unknown as Player[]);
    };
    load();

    const channel = supabase
      .channel(`players-${roomId}-${reloadKey}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "players", filter: `room_id=eq.${roomId}` },
        load,
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [roomId, reloadKey]);

  // Утас сэрэхэд холболтыг шинээр үүсгэнэ (унтаж байхад алдсан өөрчлөлтийг нөхнө)
  useOnResume(useCallback(() => setReloadKey((n) => n + 1), []));
  return players;
}

// Өрөөний төлөв (эхэлсэн эсэх, шат) өөрчлөгдөхөд дуудагдана
export function useRoomChanges(roomId: string | null, onChange: () => void) {
  useEffect(() => {
    if (!roomId) return;
    const supabase = getSupabase();
    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "rooms", filter: `id=eq.${roomId}` },
        onChange,
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, onChange]);
}
