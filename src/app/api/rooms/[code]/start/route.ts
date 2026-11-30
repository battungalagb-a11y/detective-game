import { randomInt } from "node:crypto";
import { handle, requireHost } from "@/lib/api";
import { getPlayableCharacters } from "@/lib/cases/server";
import { rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

// Тоглоом эхлүүлэх: СЕРВЕР дүрүүдийг криптограф санамсаргүй байдлаар холиод тоглогчдод онооно.
// Хөтөч хэн ямар дүр авахыг сонгох, урьдчилан таах боломжгүй.
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { room, token } = await requireHost(req, (await params).code);
    const ids = (await getPlayableCharacters(room.caseId)).map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    await rpc("start_game", { p_code: room.code, p_token: token, p_characters: ids });
    return { ok: true };
  });
}
