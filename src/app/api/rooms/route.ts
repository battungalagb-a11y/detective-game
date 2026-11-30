import { handle } from "@/lib/api";
import { listCaseSummaries } from "@/lib/cases/server";
import { ApiError, rpc } from "@/lib/supabase/server";

// Хост хэрэг сонгоод өрөө нээнэ → { code, hostToken }
export async function POST(req: Request) {
  return handle(async () => {
    const { caseId } = await req.json().catch(() => ({}));
    const found = (await listCaseSummaries()).find((c) => c.id === caseId);
    if (!found) throw new ApiError("Хэрэг олдсонгүй");
    return rpc<{ code: string; hostToken: string }>("create_room", {
      p_case_id: found.id,
      p_min: found.minPlayers,
      p_max: found.maxPlayers,
    });
  });
}
