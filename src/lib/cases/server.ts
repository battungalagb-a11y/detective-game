// Хэргийн агуулгыг хөтөч рүү илгээхээс өмнө "шүүх" газар.
// "server-only" нь энэ файлыг хөтчийн кодонд санамсаргүй орвол build-ийг зогсооно.
import "server-only";
import { readAllCases } from "./read";
import type { Case } from "./schema";

let cache: Promise<Map<string, Case>> | null = null;

async function loadCases() {
  const results = await readAllCases();
  const map = new Map<string, Case>();
  for (const r of results) {
    if (r.ok) map.set(r.data.id, r.data);
    else console.error(`[cases] ${r.file} алгасагдлаа:\n  ${r.errors.join("\n  ")}`);
  }
  return map;
}

// Хөгжүүлэлтийн үед файл засахад шууд шинэчлэгдэнэ, бодит сайт дээр нэг л удаа уншина
function cases() {
  if (process.env.NODE_ENV !== "production") return loadCases();
  return (cache ??= loadCases());
}

async function getCase(caseId: string) {
  const c = (await cases()).get(caseId);
  if (!c) throw new Error(`Хэрэг олдсонгүй: ${caseId}`);
  return c;
}

/* ---------- Хөтөч рүү илгээж болох хэсэгчилсэн харагдацууд ---------- */

// Хост хэрэг сонгох үед: нэр, оршил, тоглогчийн тоо. Нууц юу ч байхгүй.
export async function listCaseSummaries() {
  return [...(await cases()).values()].map((c) => ({
    id: c.id,
    title: c.title,
    minPlayers: c.minPlayers,
    maxPlayers: c.maxPlayers,
    stageCount: c.stages.length,
  }));
}

// Тоглогч авах дүрүүдийн нийтийн танилцуулга (дүр хуваарилахад)
export async function getPlayableCharacters(caseId: string) {
  return (await getCase(caseId)).characters
    .filter((ch) => ch.playable)
    .map(({ id, name, publicDescription }) => ({ id, name, publicDescription }));
}

function clampStage(c: Case, stageIndex: number) {
  return Math.max(0, Math.min(stageIndex, c.stages.length - 1));
}

// Бүх хүнд нээлттэй: оршил, дүрүүд, одоогийн шат хүртэлх сэжүүр ба мэдүүлгүүд
export async function getPublicView(caseId: string, stageIndex: number) {
  const c = await getCase(caseId);
  const upTo = c.stages.slice(0, clampStage(c, stageIndex) + 1);
  const names = new Map(c.characters.map((ch) => [ch.id, ch.name]));
  return {
    title: c.title,
    intro: c.intro,
    stage: { index: upTo.length - 1, title: upTo.at(-1)!.title, total: c.stages.length },
    characters: c.characters.map(({ id, name, playable, publicDescription }) => ({
      id, name, playable, publicDescription,
    })),
    clues: upTo.flatMap((s) => s.publicClues.map((cl) => ({ ...cl, stageTitle: s.title }))),
    npcStatements: upTo.flatMap((s) =>
      s.npcStatements.map((st) => ({ ...st, name: names.get(st.characterId)!, stageTitle: s.title })),
    ),
  };
}

// Зөвхөн тухайн дүрийн эзэнд: одоогийн шат хүртэлх хувийн мэдээлэл
export async function getPrivateView(caseId: string, characterId: string, stageIndex: number) {
  const c = await getCase(caseId);
  const ch = c.characters.find((x) => x.id === characterId && x.playable);
  if (!ch) throw new Error(`Тоглогчийн дүр олдсонгүй: ${characterId}`);
  const upTo = c.stages.slice(0, clampStage(c, stageIndex) + 1);
  return {
    character: { id: ch.id, name: ch.name },
    notes: upTo
      .filter((s) => s.privateInfo[characterId])
      .map((s) => ({ stageTitle: s.title, text: s.privateInfo[characterId] })),
  };
}

// Хариулт — зөвхөн тоглоом дууссаны дараа дуудна
export async function getSolution(caseId: string) {
  const c = await getCase(caseId);
  const culprit = c.characters.find((ch) => ch.id === c.solution.culpritId)!;
  return { ...c.solution, culpritName: culprit.name };
}
