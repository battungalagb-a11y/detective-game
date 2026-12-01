import "server-only";
import type { NightState } from "@/lib/cases/server";
import { ApiError, getServerSupabase } from "@/lib/supabase/server";

// Энэ өрөөнд тоглогчдод оногдсон дүрүүд (нийтэд ил: players.character_id)
export async function loadInPlay(roomId: string): Promise<(string | null)[]> {
  const { data, error } = await getServerSupabase().from("players").select("character_id").eq("room_id", roomId);
  if (error) {
    console.error("[loadInPlay]", error);
    throw new ApiError("Тоглогчдын мэдээллийг уншиж чадсангүй", 500);
  }
  return (data ?? []).map((p) => p.character_id);
}

// Шөнийн горимын нийтэд ил төлвийг өгөгдлийн сангаас уншина (хэн алагдсан, хэн түгжигдсэн, өдрийн дүн).
// Энд нууц юу ч байхгүй. Хэн алуурчин болохыг өгөгдлийн сангийн хаалттай хүснэгт л мэднэ.
export async function loadNightState(roomId: string): Promise<NightState> {
  const sb = getServerSupabase();
  const [players, rounds] = await Promise.all([
    sb.from("players").select("character_id, died_round, detained_round, ghost_clue").eq("room_id", roomId),
    sb.from("rounds").select("round, accused_id, victim_id, correct").eq("room_id", roomId).order("round"),
  ]);
  const error = players.error ?? rounds.error;
  if (error) {
    console.error("[loadNightState]", error);
    throw new ApiError("Өгөгдлийн сан шинэчлэгдээгүй байна. supabase/005 файлыг ажиллуулна уу.", 500);
  }
  return {
    players: (players.data ?? []).map((p) => ({
      characterId: p.character_id, diedRound: p.died_round, detainedRound: p.detained_round, ghostClue: p.ghost_clue,
    })),
    rounds: (rounds.data ?? []).map((r) => ({
      round: r.round, accusedId: r.accused_id, victimId: r.victim_id, correct: r.correct,
    })),
  };
}
