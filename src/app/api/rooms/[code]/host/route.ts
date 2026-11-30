import { handle, requireHost } from "@/lib/api";
import { getPlayableCharacters, listCaseSummaries } from "@/lib/cases/server";

type Ctx = { params: Promise<{ code: string }> };

// Хостын дэлгэц: өрөө + хэргийн нэр + дүрүүдийн нийтийн нэрс
export async function GET(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { room } = await requireHost(req, (await params).code);
    const summary = (await listCaseSummaries()).find((c) => c.id === room.caseId);
    const characters = summary ? await getPlayableCharacters(room.caseId) : [];
    return {
      room,
      caseTitle: summary?.title ?? "(хэрэг олдсонгүй)",
      characters: characters.map(({ id, name }) => ({ id, name })),
    };
  });
}
