"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import type { Player } from "@/lib/room";

// Өрөөнд байгаа тоглогчдыг ачаалаад, шинэ хүн орох бүрт шууд шинэчилнэ (Realtime)
export function usePlayers(roomId: string | null) {
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    if (!roomId) return;
    const supabase = getSupabase();
    let active = true;

    const load = async () => {
      const { data } = await supabase
        .from("players")
        .select("*")
        .eq("room_id", roomId)
        .order("joined_at");
      if (active && data) setPlayers(data as Player[]);
    };
    load();

    const channel = supabase
      .channel(`players-${roomId}`)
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
  }, [roomId]);

  return players;
}
