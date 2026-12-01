import { handle, requireHost } from "@/lib/api";
import { getPlayableCharacters, getPublicView, listCaseSummaries } from "@/lib/cases/server";
import { loadInPlay, loadNightState } from "@/lib/nights";

type Ctx = { params: Promise<{ code: string }> };

// Хостын (нийтийн) дэлгэц: өрөө, дүрүүдийн нэр, нийтийн сэжүүр. Хувийн мэдээлэл БАЙХГҮЙ.
export async function GET(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { room } = await requireHost(req, (await params).code);
    const summary = (await listCaseSummaries()).find((c) => c.id === room.caseId);
    const characters = summary ? await getPlayableCharacters(room.caseId) : [];
    const started = room.status !== "lobby";
    const night = started && room.mode === "nights" ? await loadNightState(room.roomId) : undefined;
    const inPlay = started && room.mode !== "nights" ? await loadInPlay(room.roomId) : undefined;
    return {
      room,
      serverNow: Date.now(),
      caseTitle: summary?.title ?? "(хэрэг олдсонгүй)",
      caseMode: summary?.mode ?? "classic",
      characters: characters.map(({ id, name }) => ({ id, name })),
      publicView: started && summary ? await getPublicView(room.caseId, room.stage, night, inPlay) : null,
    };
  });
}
