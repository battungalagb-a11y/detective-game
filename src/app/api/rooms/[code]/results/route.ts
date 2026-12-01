import { handle } from "@/lib/api";
import { getReveal } from "@/lib/cases/server";
import { normalizeCode } from "@/lib/room";
import { ApiError, rpc } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ code: string }> };

type Results = {
  caseId: string;
  mode?: "classic" | "nights";
  outcome?: "caught" | "escaped" | null;
  tally: { suspectId: string; votes: number }[];
  rounds?: { round: number; accusedId: string | null; correct: boolean; victimId: string | null; votes: number }[];
  cast: { name: string; characterId: string | null; diedRound?: number | null }[];
};

// Тайлал: өгөгдлийн сан "finished" гэж батлахаас өмнө ЮУ Ч буцаахгүй
export async function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const results = await rpc<Results | null>("get_results", { p_code: normalizeCode((await params).code) });
    if (!results) throw new ApiError("Тоглоом хараахан дуусаагүй байна", 403);

    const reveal = await getReveal(results.caseId);
    const names = new Map(reveal.suspects.map((s) => [s.id, s.name]));
    const name = (id: string | null) => (id ? names.get(id) ?? id : null);
    const totalVotes = results.tally.reduce((n, t) => n + t.votes, 0);
    const nights = results.mode === "nights";
    const inPlay = new Set(results.cast.map((p) => p.characterId));
    return {
      title: reveal.title,
      culprit: reveal.culprit,
      motive: reveal.motive,
      method: reveal.method,
      explanation: reveal.explanation,
      totalVotes,
      tally: results.tally.map((t) => ({ ...t, name: names.get(t.suspectId) ?? t.suspectId })),
      nights: nights
        ? {
            outcome: results.outcome ?? "escaped",
            ending: results.outcome === "caught" ? reveal.endings?.caught ?? null : reveal.endings?.escaped ?? null,
            rounds: (results.rounds ?? []).map((r) => ({
              day: r.round + 1, accused: name(r.accusedId), correct: r.correct, victim: name(r.victimId), votes: r.votes,
            })),
          }
        : null,
      characters: reveal.characters
        .filter((ch) => !nights || inPlay.has(ch.id))
        .map((ch) => {
          const p = results.cast.find((x) => x.characterId === ch.id);
          return { ...ch, playedBy: p?.name ?? null, died: p?.diedRound != null };
        }),
    };
  });
}
