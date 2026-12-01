import { handle, requirePlayer } from "@/lib/api";
import { getGhostOptions } from "@/lib/cases/server";
import { ApiError, rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

// Сүнс: бүгдэд нэг сэжүүр үлдээх { clueId }
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const me = await requirePlayer(req, (await params).code);
    if (me.mode !== "nights" || !me.characterId) throw new ApiError("Энэ хэрэгт сүнс байхгүй");
    const { clueId } = await req.json().catch(() => ({}));
    const valid = (await getGhostOptions(me.caseId, me.characterId)).map((g) => g.id);
    await rpc("leave_ghost_clue", {
      p_token: req.headers.get("x-player-token"),
      p_clue: typeof clueId === "string" ? clueId : "",
      p_valid: valid,
    });
    return { ok: true };
  });
}
