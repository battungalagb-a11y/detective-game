import { handle, requirePlayer } from "@/lib/api";
import { getSuspects } from "@/lib/cases/server";
import { loadNightState } from "@/lib/nights";
import { rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

// Тоглогч: нууц санал { suspectId }
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const me = await requirePlayer(req, (await params).code);
    const { suspectId } = await req.json().catch(() => ({}));
    const night = me.mode === "nights" ? await loadNightState(me.roomId) : undefined;
    const valid = (await getSuspects(me.caseId, night)).map((s) => s.id);
    return rpc<{ voted: number; total: number }>("cast_vote", {
      p_token: req.headers.get("x-player-token"),
      p_suspect: typeof suspectId === "string" ? suspectId : "",
      p_valid: valid,
    });
  });
}
