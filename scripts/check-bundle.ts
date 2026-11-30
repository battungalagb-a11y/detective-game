// Build-ийн дараа: хөтөч рүү очих бүх файлд хэргийн нууц текст орсон эсэхийг шалгана.
// Олдвол build-ийг зогсооно (Vercel дээр шинэ хувилбар гарахгүй).
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { readAllCases } from "../src/lib/cases/read";

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const out: string[] = [];
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

async function main() {
  const secrets: { label: string; text: string }[] = [];
  for (const r of await readAllCases()) {
    if (!r.ok) continue;
    const c = r.data;
    const add = (label: string, t: string) => {
      const snippet = t.trim().slice(0, 30);
      if (snippet.length >= 10) secrets.push({ label: `${c.id}: ${label}`, text: snippet });
    };
    c.stages.forEach((s) => {
      Object.entries(s.privateInfo).forEach(([who, t]) => add(`${s.id} хувийн (${who})`, t));
      s.publicClues.forEach((cl) => add(`${s.id} сэжүүр ${cl.id}`, cl.text));
      s.npcStatements.forEach((st) => add(`${s.id} мэдүүлэг`, st.text));
    });
    add("хариулт (сэдэл)", c.solution.motive);
    add("хариулт (арга)", c.solution.method);
    add("хариулт (тайлбар)", c.solution.explanation);
  }

  // Хөтөч рүү очдог JS/CSS + урьдчилан бэлдсэн HTML/RSC хуудсууд
  const files = [
    ...(await walk(".next/static")),
    ...(await walk(".next/server/app")).filter((f) => /\.(html|rsc|body)$/.test(f)),
    ...(await walk("public")),
  ];
  const leaks: string[] = [];
  for (const f of files) {
    const body = await readFile(f, "utf8").catch(() => "");
    for (const s of secrets) if (body.includes(s.text)) leaks.push(`${s.label} → ${f}`);
    if (/culpritId|privateInfo/.test(body)) leaks.push(`хэргийн бүтцийн нэр → ${f}`);
  }

  if (leaks.length) {
    console.error(`❌ Хөтчийн кодонд хэргийн нууц орсон байна:\n  ${leaks.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`✅ Хөтчийн ${files.length} файлыг шалгалаа — ${secrets.length} нууц текстийн нэг нь ч алга.`);
}

main();
