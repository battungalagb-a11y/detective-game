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
  kind: "clue" | "statement" | "ghost";
  title: string;
  text: string;
  stageIndex: number;
  stageTitle: string;
  room?: string; // зураг дээрх өрөө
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
    mode: c.nights ? ("nights" as const) : ("classic" as const),
  }));
}

/* ---------- Шөнийн горим ---------- */

// Өрөөний нийтэд ил төлөв (өгөгдлийн сангаас): хэн алагдсан, хэн түгжигдсэн, сүнс ямар сэжүүр үлдээсэн
export type NightState = {
  players: { characterId: string | null; diedRound: number | null; detainedRound: number | null; ghostClue: string | null }[];
  rounds: { round: number; accusedId: string | null; victimId: string | null; correct: boolean }[];
};

export async function isNightsCase(caseId: string) {
  return Boolean(getCase(caseId).nights);
}

// ЗӨВХӨН сервер дээр: тоглоом эхлүүлэхэд өгөгдлийн сангийн нууц хүснэгт рүү явуулна
export async function getNightsSetup(caseId: string) {
  const c = getCase(caseId);
  if (!c.nights) throw new Error(`Энэ хэрэг шөнийн горимгүй: ${caseId}`);
  const playable = c.characters.filter((ch) => ch.playable);
  return {
    required: playable.filter((ch) => ch.alwaysInPlay).map((ch) => ch.id),
    optional: playable.filter((ch) => !ch.alwaysInPlay).map((ch) => ch.id),
    culpritId: c.solution.culpritId,
    victimOrder: c.nights.victimOrder,
    stageCount: c.stages.length,
  };
}

function ghostOptions(c: Case, characterId: string) {
  return c.nights?.ghostClues[characterId] ?? c.nights?.defaultGhostClues ?? [];
}

// Сүнсний сонгож болох сэжүүрүүд (зөвхөн тухайн сүнсэнд)
export async function getGhostOptions(caseId: string, characterId: string) {
  return ghostOptions(getCase(caseId), characterId).map(({ id, title, text }) => ({ id, title, text }));
}

// Санал өгөх боломжтой: амьд, түгжигдээгүй, тоглоомд байгаа дүрүүд
function nightSuspects(c: Case, night: NightState) {
  const alive = new Set(
    night.players.filter((p) => p.characterId && p.diedRound === null && p.detainedRound === null).map((p) => p.characterId),
  );
  return c.characters.filter((ch) => alive.has(ch.id)).map(({ id, name }) => ({ id, name }));
}

// Өдөр бүрийн тойм: хэнийг түгжсэн, шөнө хэн алагдсан
function nightLog(c: Case, night: NightState, upToStage: number) {
  const name = (id: string | null) => (id ? c.characters.find((ch) => ch.id === id)?.name ?? id : null);
  return night.rounds
    .filter((r) => r.round < upToStage)
    .map((r) => ({ day: r.round + 1, accused: name(r.accusedId), victim: name(r.victimId) }));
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

// Санал өгөх боломжит сэжигтнүүд (энгийн горимд бүх дүр, шөнийн горимд амьд, түгжигдээгүй тоглогчид)
export async function getSuspects(caseId: string, night?: NightState) {
  const c = getCase(caseId);
  if (c.nights && night) return nightSuspects(c, night);
  return c.characters.map(({ id, name }) => ({ id, name }));
}

// Энгийн горимд тоглоом эхлүүлэх: заавал дүрүүд + нэмэлт дүрүүд (дараалалтай эсвэл санамсаргүй)
export async function getClassicSetup(caseId: string) {
  const c = getCase(caseId);
  const playable = c.characters.filter((ch) => ch.playable);
  const extra = playable.filter((ch) => !ch.alwaysInPlay).map((ch) => ch.id);
  return {
    required: playable.filter((ch) => ch.alwaysInPlay).map((ch) => ch.id),
    // optionalOrder-д байгаа нь эхэнд (тэр дарааллаар), үлдсэн нь араас нь
    ordered: c.optionalOrder ? [...c.optionalOrder, ...extra.filter((x) => !c.optionalOrder!.includes(x))] : null,
    optional: extra,
  };
}

// Бүгдэд нээлттэй: оршил, дүрүүд, ОДООГИЙН шат хүртэлх сэжүүр.
// Тоглогчгүй дүрийн мэдүүлэг нийтийн сэжүүрт автоматаар нэмэгдэнэ.
// Нэмэлт тоглогчийн дүрийг (жишээ нь 5 тоглогчтой үед Хулан) хэн ч аваагүй бол түүний мэдүүлэг мөн нээгдэнэ.
// inPlay: энэ өрөөнд тоглогчид оногдсон дүрүүдийн id (шөнийн горимд night-аас авна)
export async function getPublicView(caseId: string, stageIndex: number, night?: NightState, inPlay?: (string | null)[]) {
  const c = getCase(caseId);
  const played = inPlay ?? night?.players.map((p) => p.characterId);
  const playedSet = played ? new Set(played.filter(Boolean)) : null;
  const playableIds = new Set(c.characters.filter((ch) => ch.playable).map((ch) => ch.id));
  const showStatement = (characterId: string) =>
    !playableIds.has(characterId) || (playedSet !== null && !playedSet.has(characterId));
  const current = clampStage(c, stageIndex);
  const names = new Map(c.characters.map((ch) => [ch.id, ch.name]));
  const n = c.nights && night ? c.nights : null;
  // Шөнө алагдсан хүмүүс ба тэдний сүнсний сэжүүр (тухайн өдрийн эхэнд)
  const nightClues = (i: number): ClueItem[] =>
    !n || !night
      ? []
      : night.players
          .filter((p) => p.characterId && p.diedRound === i)
          .flatMap((p) => {
            const id = p.characterId!;
            const nm = names.get(id) ?? id;
            const note = n.victimNotes[id] ?? n.defaultVictimNote;
            const ghost = p.ghostClue ? ghostOptions(c, id).find((g) => g.id === p.ghostClue) : undefined;
            return [
              { id: `victim-${id}`, kind: "clue" as const, title: note.title.replaceAll("{name}", nm),
                text: note.text.replaceAll("{name}", nm), stageIndex: i, stageTitle: c.stages[i].title },
              ...(ghost
                ? [{ id: `ghost-${id}`, kind: "ghost" as const, title: ghost.title, text: ghost.text,
                     stageIndex: i, stageTitle: c.stages[i].title }]
                : []),
            ];
          });
  const clues: ClueItem[] = c.stages.slice(0, current + 1).flatMap((s, i) => [
    ...nightClues(i),
    ...s.publicClues.map((cl) => ({
      id: cl.id, kind: "clue" as const, title: cl.title, text: cl.text, stageIndex: i, stageTitle: s.title, room: cl.room,
    })),
    ...s.npcStatements.filter((st) => showStatement(st.characterId)).map((st, j) => ({
      id: `${s.id}-npc-${st.characterId}-${j}`, kind: "statement" as const,
      title: `Мэдүүлэг: ${names.get(st.characterId)}`, text: st.text, stageIndex: i, stageTitle: s.title,
    })),
  ]);
  return {
    caseId: c.id, // хэргийн газрын зургийг (lib/maps.ts) олоход
    title: c.title,
    intro: c.intro,
    stage: { index: current, title: c.stages[current].title, total: c.stages.length },
    characters: c.characters.map(({ id, name, playable, publicDescription }) => ({
      id, name, playable, publicDescription,
    })),
    clues,
    mode: c.nights ? ("nights" as const) : ("classic" as const),
    nightLog: n && night ? nightLog(c, night, current) : [],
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
    endings: c.nights?.endings ?? null,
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
