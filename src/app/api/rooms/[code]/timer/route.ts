import { handle, requireHost } from "@/lib/api";
import { rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

// Хост: хэлэлцүүлгийн цаг хэмжигч { seconds } (0 = зогсоох)
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { room, token } = await requireHost(req, (await params).code);
    const { seconds } = await req.json().catch(() => ({}));
    await rpc("set_timer", { p_code: room.code, p_token: token, p_seconds: Number(seconds) || 0 });
    return { ok: true };
  });
}
