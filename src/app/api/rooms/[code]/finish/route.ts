import { handle, requireHost } from "@/lib/api";
import { rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

// Хост: санал хураалтыг хаах (хэн нэгэн санал өгөхгүй удвал)
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { room, token } = await requireHost(req, (await params).code);
    await rpc("finish_voting", { p_code: room.code, p_token: token });
    return { ok: true };
  });
}
