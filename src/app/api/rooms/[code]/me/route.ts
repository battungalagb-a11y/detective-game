import { handle, requirePlayer } from "@/lib/api";
import { getPrivateView, getPublicView, getSuspects } from "@/lib/cases/server";

type Ctx = { params: Promise<{ code: string }> };

// Тоглогчийн утас: "би хэн бэ" + зөвхөн ӨӨРИЙН дүрийн мэдээлэл + нийтийн сэжүүр (одоогийн шат хүртэл)
export async function GET(req: Request, { params }: Ctx) {
  return handle(async () => {
    const me = await requirePlayer(req, (await params).code);
    const base = {
      serverNow: Date.now(),
      player: { id: me.playerId, name: me.name },
      room: { id: me.roomId, code: me.code, status: me.status, stage: me.stage, timerEndsAt: me.timerEndsAt },
    };
    if (me.status === "lobby" || !me.characterId) return base;

    const [publicView, privateView] = await Promise.all([
      getPublicView(me.caseId, me.stage),
      getPrivateView(me.caseId, me.characterId, me.stage),
    ]);
    return {
      ...base,
      character: privateView.character,
      notes: privateView.notes,
      publicView,
      vote: {
        hasVoted: me.hasVoted,
        myVote: me.myVote,
        suspects: me.status === "voting" ? await getSuspects(me.caseId) : [],
      },
    };
  });
}
