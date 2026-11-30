import { handle } from "@/lib/api";
import { getReveal } from "@/lib/cases/server";
import { normalizeCode } from "@/lib/room";
import { ApiError, rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

type Results = {
  caseId: string;
  tally: { suspectId: string; votes: number }[];
  cast: { name: string; characterId: string | null }[];
};

// Тайлал: өгөгдлийн сан "finished" гэж батлахаас өмнө ЮУ Ч буцаахгүй
export async function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const results = await rpc<Results | null>("get_results", { p_code: normalizeCode((await params).code) });
    if (!results) throw new ApiError("Тоглоом хараахан дуусаагүй байна", 403);

    const reveal = await getReveal(results.caseId);
    const names = new Map(reveal.suspects.map((s) => [s.id, s.name]));
    const totalVotes = results.tally.reduce((n, t) => n + t.votes, 0);
    return {
      title: reveal.title,
      culprit: reveal.culprit,
      motive: reveal.motive,
      method: reveal.method,
      explanation: reveal.explanation,
      totalVotes,
      tally: results.tally.map((t) => ({ ...t, name: names.get(t.suspectId) ?? t.suspectId })),
      characters: reveal.characters.map((ch) => ({
        ...ch,
        playedBy: results.cast.find((p) => p.characterId === ch.id)?.name ?? null,
      })),
    };
  });
}
