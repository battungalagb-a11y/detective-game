import { handle, requirePlayer } from "@/lib/api";
import { getGhostOptions, getPrivateView, getPublicView, getSuspects } from "@/lib/cases/server";
import { loadInPlay, loadNightState } from "@/lib/nights";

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

    const nights = me.mode === "nights";
    const night = nights ? await loadNightState(me.roomId) : undefined;
    const inPlay = nights ? undefined : await loadInPlay(me.roomId);
    const [publicView, privateView] = await Promise.all([
      getPublicView(me.caseId, me.stage, night, inPlay),
      getPrivateView(me.caseId, me.characterId, me.stage),
    ]);
    const isGhost = nights && me.diedRound != null;
    return {
      ...base,
      character: privateView.character,
      notes: privateView.notes,
      publicView,
      // Шөнийн горим: би сүнс үү, түгжигдсэн үү. Сүнс бол сэжүүр сонгох боломж (зөвхөн надад).
      fate: nights
        ? {
            diedRound: me.diedRound ?? null,
            detainedRound: me.detainedRound ?? null,
            ghost: isGhost
              ? { chosen: me.ghostClue ?? null, options: me.ghostClue ? [] : await getGhostOptions(me.caseId, me.characterId) }
              : null,
          }
        : null,
      vote: {
        hasVoted: me.hasVoted,
        myVote: me.myVote,
        suspects: me.status === "voting" && !isGhost ? await getSuspects(me.caseId, night) : [],
      },
    };
  });
}
