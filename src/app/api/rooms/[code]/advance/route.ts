import { handle, requireHost } from "@/lib/api";
import { getStageCount } from "@/lib/cases/server";
import { rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

// Хост: дараагийн шат (сүүлийн шатны дараа → санал хураалт)
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { room, token } = await requireHost(req, (await params).code);
    await rpc("advance_stage", {
      p_code: room.code,
      p_token: token,
      p_stage_count: await getStageCount(room.caseId),
    });
    return { ok: true };
  });
}
