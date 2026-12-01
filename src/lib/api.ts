import "server-only";
import { NextResponse } from "next/server";
import { ApiError, rpc } from "@/lib/supabase/server";
import { normalizeCode } from "@/lib/room";

export type RoomStatus = "lobby" | "playing" | "voting" | "finished";

export type HostRoom = {
  roomId: string;
  code: string;
  status: RoomStatus;
  stage: number;
  caseId: string;
  minPlayers: number;
  maxPlayers: number;
  timerEndsAt: string | null;
  mode?: "classic" | "nights";
};

export type PlayerSession = {
  playerId: string;
  name: string;
  characterId: string | null;
  roomId: string;
  code: string;
  status: RoomStatus;
  stage: number;
  caseId: string;
  timerEndsAt: string | null;
  hasVoted: boolean;
  myVote: string | null;
  mode?: "classic" | "nights";
  diedRound?: number | null;
  detainedRound?: number | null;
  ghostClue?: string | null;
};

// API маршрут бүрийг алдааг барьдаг ороодоор ороож, JSON хариу буцаана
export async function handle(fn: () => Promise<unknown>) {
  try {
    return NextResponse.json(await fn());
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    const why = e instanceof Error ? e.message.slice(0, 160) : String(e);
    return NextResponse.json({ error: `Серверийн алдаа: ${why}` }, { status: 500 });
  }
}

export async function requireHost(req: Request, code: string) {
  const token = req.headers.get("x-host-token");
  if (!token) throw new ApiError("Хостын түлхүүр алга", 401);
  const room = await rpc<HostRoom | null>("get_host_room", { p_code: normalizeCode(code), p_token: token });
  if (!room) throw new ApiError("Та энэ өрөөний хост биш байна", 403);
  return { room, token };
}

export async function requirePlayer(req: Request, code: string) {
  const token = req.headers.get("x-player-token");
  if (!token) throw new ApiError("Тоглогчийн түлхүүр алга", 401);
  const me = await rpc<PlayerSession | null>("get_player", { p_token: token });
  if (!me || me.code !== normalizeCode(code)) throw new ApiError("Та энэ өрөөнд нэгдээгүй байна", 401);
  return me;
}
