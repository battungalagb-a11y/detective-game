// Хэргийн JSON файлын бүтэц (дүрэм). Файл энэ дүрэмд таарахгүй бол
// алдааны мэдэгдэл гаргаж, аль мөрөнд юу буруу байгааг хэлнэ.
import { z } from "zod";

const id = z
  .string()
  .regex(/^[a-z0-9_-]+$/, "id нь зөвхөн латин жижиг үсэг, тоо, - эсвэл _ байна");
const text = z.string().trim().min(1, "хоосон байж болохгүй");

export const characterSchema = z.object({
  id,
  name: text,
  // true = тоглогч авах дүр, false = тоглогчгүй дүр (мэдүүлэг өгдөг)
  playable: z.boolean(),
  // Бүх хүнд харагдах товч танилцуулга
  publicDescription: text,
  // Тоглогч цөөн байсан ч энэ дүр заавал тоглогчид оногдоно (алуурчинд заавал).
  // Ийм дүр байхгүй бол бүх дүрээс санамсаргүй сонгоно.
  alwaysInPlay: z.boolean().default(false),
});

export const clueSchema = z.object({
  id,
  title: text,
  text,
  // Хэргийн газрын зураг дээрх өрөөний id (lib/maps.ts). Өгвөл шат нээгдэхэд сэжүүр тэр өрөөнд гарна.
  room: id.optional(),
});

export const npcStatementSchema = z.object({
  characterId: id,
  text,
});

export const stageSchema = z.object({
  id,
  title: text,
  // Энэ шатанд бүх тоглогчид нээгдэх сэжүүрүүд
  publicClues: z.array(clueSchema).default([]),
  // Тоглогчгүй дүрүүдийн мэдүүлэг (энэ шатанд бүгдэд нээгдэнэ)
  npcStatements: z.array(npcStatementSchema).default([]),
  // Дүр тус бүрийн зөвхөн өөрт нь харагдах мэдээлэл: { "дүрийн id": "текст" }
  privateInfo: z.record(id, text).default({}),
});

export const solutionSchema = z.object({
  culpritId: id,
  motive: text,
  method: text,
  explanation: text,
});

const noteSchema = z.object({ title: text, text });

// Шөнийн горим: өдөр бүр санал хураана, буруу бол шөнө нэг тоглогч алагдана.
// stages = өдрүүд. Өдөр бүрийн төгсгөлд санал хураалт болно.
export const nightsSchema = z.object({
  // Хохирогч болох дарааллаар (тоглоомд байгаа, амьд, түгжигдээгүй эхний хүн алагдана)
  victimOrder: z.array(id).min(1),
  // Тухайн дүр алагдахад бүгдэд нээгдэх сэжүүр
  victimNotes: z.record(id, noteSchema).default({}),
  // victimNotes-д байхгүй хүн алагдвал ({name} = дүрийн нэр)
  defaultVictimNote: noteSchema,
  // Сүнс болсон тоглогч эдгээрээс НЭГИЙГ сонгож бүгдэд үлдээнэ
  ghostClues: z.record(id, z.array(clueSchema).min(1)).default({}),
  defaultGhostClues: z.array(clueSchema).min(1),
  endings: z.object({ caught: text, escaped: text }),
});

export const caseSchema = z
  .object({
    id,
    title: text,
    // Тоглоом эхлэхэд бүгдэд уншиж өгөх оршил
    intro: text,
    minPlayers: z.number().int().min(1),
    maxPlayers: z.number().int().min(1),
    characters: z.array(characterSchema).min(1),
    stages: z.array(stageSchema).min(1),
    solution: solutionSchema,
    nights: nightsSchema.optional(),
    // Энгийн горим: alwaysInPlay-гүй дүрүүд аль дарааллаар нэмэгдэх вэ (өгөөгүй бол санамсаргүй)
    optionalOrder: z.array(id).optional(),
  })
  .superRefine((c, ctx) => {
    const issue = (message: string, path: (string | number)[]) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, message, path });

    const byId = new Map(c.characters.map((ch) => [ch.id, ch]));
    if (byId.size !== c.characters.length) issue("дүрийн id давхардсан байна", ["characters"]);

    const playable = c.characters.filter((ch) => ch.playable).length;
    if (c.minPlayers > c.maxPlayers) issue("minPlayers нь maxPlayers-ээс их байна", ["minPlayers"]);
    if (playable < c.maxPlayers)
      issue(`тоглогч авах дүр ${playable} байна, maxPlayers (${c.maxPlayers})-оос цөөн`, ["maxPlayers"]);

    if (!byId.has(c.solution.culpritId))
      issue(`гэмт этгээд "${c.solution.culpritId}" дүрийн жагсаалтад алга`, ["solution", "culpritId"]);

    const stageIds = new Set<string>();
    const clueIds = new Set<string>();
    c.stages.forEach((s, si) => {
      if (stageIds.has(s.id)) issue(`шатны id "${s.id}" давхардсан`, ["stages", si, "id"]);
      stageIds.add(s.id);
      s.publicClues.forEach((cl, ci) => {
        if (clueIds.has(cl.id)) issue(`сэжүүрийн id "${cl.id}" давхардсан`, ["stages", si, "publicClues", ci, "id"]);
        clueIds.add(cl.id);
      });
      s.npcStatements.forEach((st, ni) => {
        const ch = byId.get(st.characterId);
        if (!ch) issue(`"${st.characterId}" дүр олдсонгүй`, ["stages", si, "npcStatements", ni]);
        // Тоглогчийн дүр мэдүүлэгтэй байж болно, гэхдээ зөвхөн нэмэлт (alwaysInPlay-гүй) дүр.
        // Тэр дүрийг хэн ч аваагүй үед л мэдүүлэг нь бүгдэд нээгдэнэ.
        else if (ch.playable && (ch.alwaysInPlay || !c.characters.some((x) => x.playable && x.alwaysInPlay)))
          issue(
            `"${st.characterId}" бол заавал тоглогдох дүр, мэдүүлэг нь privateInfo-д байх ёстой (мэдүүлэг зөвхөн нэмэлт дүрд)`,
            ["stages", si, "npcStatements", ni],
          );
      });
      for (const key of Object.keys(s.privateInfo)) {
        const ch = byId.get(key);
        if (!ch) issue(`"${key}" дүр олдсонгүй`, ["stages", si, "privateInfo", key]);
        else if (!ch.playable) issue(`"${key}" бол тоглогчгүй дүр, хувийн мэдээлэл авахгүй`, ["stages", si, "privateInfo", key]);
      }
    });

    // Энгийн горимд заавал дүрүүд байвал алуурчин тэдний нэг байх ёстой (5 тоглогчтой үед ч оногдохын тулд)
    const alwaysCount = c.characters.filter((ch) => ch.playable && ch.alwaysInPlay).length;
    if (!c.nights && alwaysCount > 0) {
      const culprit = byId.get(c.solution.culpritId);
      if (culprit && !(culprit.playable && culprit.alwaysInPlay))
        issue("алуурчин тоглогчийн дүр, alwaysInPlay: true байх ёстой", ["solution", "culpritId"]);
      if (alwaysCount > c.minPlayers)
        issue(`alwaysInPlay дүр ${alwaysCount} байна, minPlayers (${c.minPlayers})-оос олон`, ["minPlayers"]);
    }
    (c.optionalOrder ?? []).forEach((oid, oi) => {
      const ch = byId.get(oid);
      if (!ch) issue(`"${oid}" дүр олдсонгүй`, ["optionalOrder", oi]);
      else if (!ch.playable || ch.alwaysInPlay) issue(`"${oid}" нэмэлт тоглогчийн дүр биш`, ["optionalOrder", oi]);
    });

    if (c.nights) {
      const n = c.nights;
      const playableIds = (ids: string[], where: (string | number)[]) =>
        ids.forEach((cid) => {
          const ch = byId.get(cid);
          if (!ch) issue(`"${cid}" дүр олдсонгүй`, where);
          else if (!ch.playable) issue(`"${cid}" тоглогчийн дүр биш`, where);
          else if (cid === c.solution.culpritId) issue(`алуурчин "${cid}" энд байж болохгүй`, where);
        });
      playableIds(n.victimOrder, ["nights", "victimOrder"]);
      playableIds(Object.keys(n.victimNotes), ["nights", "victimNotes"]);
      playableIds(Object.keys(n.ghostClues), ["nights", "ghostClues"]);
      const culprit = byId.get(c.solution.culpritId);
      if (culprit && !(culprit.playable && culprit.alwaysInPlay))
        issue("шөнийн горимд алуурчин тоглогчийн дүр, alwaysInPlay: true байх ёстой", ["solution", "culpritId"]);
      const always = c.characters.filter((ch) => ch.playable && ch.alwaysInPlay).length;
      if (always > c.minPlayers)
        issue(`alwaysInPlay дүр ${always} байна, minPlayers (${c.minPlayers})-оос олон`, ["minPlayers"]);
      [...Object.values(n.ghostClues).flat(), ...n.defaultGhostClues].forEach((cl) => {
        if (clueIds.has(cl.id)) issue(`сэжүүрийн id "${cl.id}" давхардсан`, ["nights", "ghostClues"]);
        clueIds.add(cl.id);
      });
    }
  });

export type Case = z.infer<typeof caseSchema>;
export type Character = z.infer<typeof characterSchema>;
export type Clue = z.infer<typeof clueSchema>;
