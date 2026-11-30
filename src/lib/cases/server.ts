// Хэргийн агуулгыг хөтөч рүү илгээхээс өмнө "шүүх" газар.
// Хөтөч рүү ЗӨВХӨН энд буй функцуудын буцаасан хэсэгчилсэн мэдээлэл явна.
import "server-only";
import { CASES } from "./data.generated";
import type { Case } from "./schema";

const byId = new Map(CASES.map((c) => [c.id, c]));

function getCase(caseId: string): Case {
  const c = byId.get(caseId);
  if (!c) throw new Error(`Хэрэг олдсонгүй: ${caseId}`);
  return c;
}

function clampStage(c: Case, stageIndex: number) {
  return Math.max(0, Math.min(stageIndex, c.stages.length - 1));
}

export type ClueItem = {
  id: string;
  kind: "clue" | "statement";
  title: string;
  text: string;
  stageIndex: number;
  stageTitle: string;
};

/* ---------- Хөтөч рүү илгээж болох хэсэгчилсэн харагдацууд ---------- */

// Хэрэг сонгох: нэр, тоглогчийн тоо. Нууц юу ч байхгүй.
export async function listCaseSummaries() {
  return CASES.map((c) => ({
    id: c.id,
    title: c.title,
    minPlayers: c.minPlayers,
    maxPlayers: c.maxPlayers,
    stageCount: c.stages.length,
  }));
}

export async function getStageCount(caseId: string) {
  return getCase(caseId).stages.length;
}

// Тоглогч авах дүрүүдийн нийтийн танилцуулга (дүр хуваарилахад)
export async function getPlayableCharacters(caseId: string) {
  return getCase(caseId)
    .characters.filter((ch) => ch.playable)
    .map(({ id, name, publicDescription }) => ({ id, name, publicDescription }));
}

// Санал өгөх боломжит сэжигтнүүд (бүх дүр — тоглогчтой, тоглогчгүй)
export async function getSuspects(caseId: string) {
  return getCase(caseId).characters.map(({ id, name }) => ({ id, name }));
}

// Бүгдэд нээлттэй: оршил, дүрүүд, ОДООГИЙН шат хүртэлх сэжүүр.
// Тоглогчгүй дүрийн мэдүүлэг нийтийн сэжүүрт автоматаар нэмэгдэнэ.
export async function getPublicView(caseId: string, stageIndex: number) {
  const c = getCase(caseId);
  const current = clampStage(c, stageIndex);
  const names = new Map(c.characters.map((ch) => [ch.id, ch.name]));
  const clues: ClueItem[] = c.stages.slice(0, current + 1).flatMap((s, i) => [
    ...s.publicClues.map((cl) => ({
      id: cl.id, kind: "clue" as const, title: cl.title, text: cl.text, stageIndex: i, stageTitle: s.title,
    })),
    ...s.npcStatements.map((st, j) => ({
      id: `${s.id}-npc-${j}`, kind: "statement" as const,
      title: `Мэдүүлэг: ${names.get(st.characterId)}`, text: st.text, stageIndex: i, stageTitle: s.title,
    })),
  ]);
  return {
    title: c.title,
    intro: c.intro,
    stage: { index: current, title: c.stages[current].title, total: c.stages.length },
    characters: c.characters.map(({ id, name, playable, publicDescription }) => ({
      id, name, playable, publicDescription,
    })),
    clues,
  };
}

// Зөвхөн тухайн дүрийн эзэнд: одоогийн шат хүртэлх хувийн мэдээлэл
export async function getPrivateView(caseId: string, characterId: string, stageIndex: number) {
  const c = getCase(caseId);
  const ch = c.characters.find((x) => x.id === characterId && x.playable);
  if (!ch) throw new Error(`Тоглогчийн дүр олдсонгүй: ${characterId}`);
  return {
    character: { id: ch.id, name: ch.name, publicDescription: ch.publicDescription },
    notes: c.stages
      .slice(0, clampStage(c, stageIndex) + 1)
      .map((s, i) => ({ stageIndex: i, stageTitle: s.title, text: s.privateInfo[characterId] }))
      .filter((n): n is { stageIndex: number; stageTitle: string; text: string } => Boolean(n.text)),
  };
}

// Тайлал — ЗӨВХӨН тоглоом дууссаны дараа дуудна (API өрөөний төлөвийг шалгана)
export async function getReveal(caseId: string) {
  const c = getCase(caseId);
  return {
    title: c.title,
    culprit: { id: c.solution.culpritId, name: c.characters.find((x) => x.id === c.solution.culpritId)!.name },
    motive: c.solution.motive,
    method: c.solution.method,
    explanation: c.solution.explanation,
    characters: c.characters
      .filter((ch) => ch.playable)
      .map((ch) => ({
        id: ch.id,
        name: ch.name,
        secrets: c.stages.flatMap((s) => (s.privateInfo[ch.id] ? [{ stageTitle: s.title, text: s.privateInfo[ch.id] }] : [])),
      })),
    suspects: c.characters.map(({ id, name }) => ({ id, name })),
  };
}
