import { handle, requirePlayer } from "@/lib/api";
import { getPlayableCharacters, getPrivateView, getPublicView } from "@/lib/cases/server";

type Ctx = { params: Promise<{ code: string }> };

// Тоглогчийн утас: "би хэн бэ" + (тоглоом эхэлсэн бол) зөвхөн өөрийн дүрийн мэдээлэл
export async function GET(req: Request, { params }: Ctx) {
  return handle(async () => {
    const me = await requirePlayer(req, (await params).code);
    const base = {
      player: { id: me.playerId, name: me.name },
      room: { id: me.roomId, code: me.code, status: me.status, stage: me.stage },
    };
    if (me.status === "lobby" || !me.characterId) return base;

    const [publicView, privateView, characters] = await Promise.all([
      getPublicView(me.caseId, me.stage),
      getPrivateView(me.caseId, me.characterId, me.stage),
      getPlayableCharacters(me.caseId),
    ]);
    const character = characters.find((c) => c.id === me.characterId)!;
    return { ...base, character, notes: privateView.notes, publicView };
  });
}
