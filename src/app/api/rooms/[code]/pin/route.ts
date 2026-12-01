import { handle, requirePlayer } from "@/lib/api";
import { getMap } from "@/lib/maps";
import { ApiError, rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

// Тоглогч зураг дээр "би энд байсан" гэж тэмдэглэнэ { room: "kupe3" } эсвэл арилгана { room: null }
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const me = await requirePlayer(req, (await params).code);
    const map = getMap(me.caseId);
    if (!map) throw new ApiError("Энэ хэрэгт зураг алга");
    const { room } = await req.json().catch(() => ({}));
    const valid = map.floors.flatMap((f) => f.rooms.map((r) => r.id));
    await rpc("set_map_room", {
      p_token: req.headers.get("x-player-token"),
      p_room: typeof room === "string" ? room : null,
      p_valid: valid,
    });
    return { ok: true };
  });
}
