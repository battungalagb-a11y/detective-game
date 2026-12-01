import { randomInt } from "node:crypto";
import { handle, requireHost } from "@/lib/api";
import { getClassicSetup, getNightsSetup, isNightsCase } from "@/lib/cases/server";
import { ApiError, getServerSupabase, rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

function shuffle<T>(ids: T[]) {
  for (let i = ids.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

// Тоглоом эхлүүлэх: СЕРВЕР дүрүүдийг криптограф санамсаргүй байдлаар холиод тоглогчдод онооно.
// Хөтөч хэн ямар дүр авахыг сонгох, урьдчилан таах боломжгүй.
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { room, token } = await requireHost(req, (await params).code);
    if (await isNightsCase(room.caseId)) {
      // Шөнийн горим: заавал байх дүрүүд + үлдсэн суудалд санамсаргүй дүрүүд.
      // Алуурчин, хохирогчийн дараалал өгөгдлийн сангийн хаалттай хүснэгтэд л хадгалагдана.
      const s = await getNightsSetup(room.caseId);
      await rpc("start_game_nights", {
        p_code: room.code,
        p_token: token,
        p_required: s.required,
        p_optional: shuffle([...s.optional]),
        p_culprit: s.culpritId,
        p_victim_order: s.victimOrder,
        p_stage_count: s.stageCount,
      });
      return { ok: true };
    }
    // Энгийн горим: заавал дүрүүд (алуурчин г.м.) + тоглогчийн тоогоор нэмэлт дүрүүд.
    // Сонгогдсон дүрүүдийг холиод тоглогчдод онооно (хэн аль дүрийг авахыг хэн ч таахгүй).
    const s = await getClassicSetup(room.caseId);
    const { count, error } = await getServerSupabase()
      .from("players").select("id", { count: "exact", head: true }).eq("room_id", room.roomId);
    if (error) throw new ApiError("Тоглогчдын тоог уншиж чадсангүй", 500);
    const extra = s.ordered ?? shuffle([...s.optional]);
    const chosen = [...s.required, ...extra].slice(0, Math.max(count ?? 0, s.required.length));
    await rpc("start_game", { p_code: room.code, p_token: token, p_characters: shuffle(chosen) });
    return { ok: true };
  });
}
