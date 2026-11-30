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
});

export const clueSchema = z.object({
  id,
  title: text,
  text,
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
        else if (ch.playable)
          issue(`"${st.characterId}" бол тоглогчийн дүр, мэдүүлэг нь privateInfo-д байх ёстой`, ["stages", si, "npcStatements", ni]);
      });
      for (const key of Object.keys(s.privateInfo)) {
        const ch = byId.get(key);
        if (!ch) issue(`"${key}" дүр олдсонгүй`, ["stages", si, "privateInfo", key]);
        else if (!ch.playable) issue(`"${key}" бол тоглогчгүй дүр, хувийн мэдээлэл авахгүй`, ["stages", si, "privateInfo", key]);
      }
    });
  });

export type Case = z.infer<typeof caseSchema>;
export type Character = z.infer<typeof characterSchema>;
export type Clue = z.infer<typeof clueSchema>;
