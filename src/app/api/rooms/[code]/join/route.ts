import { handle } from "@/lib/api";
import { normalizeCode } from "@/lib/room";
import { rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

// Тоглогч нэрээ оруулж нэгдэнэ → { playerId, token }
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { name } = await req.json().catch(() => ({}));
    return rpc<{ playerId: string; token: string }>("join_room", {
      p_code: normalizeCode((await params).code),
      p_name: typeof name === "string" ? name : "",
    });
  });
}
