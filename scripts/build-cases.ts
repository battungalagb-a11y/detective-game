// cases/*.json файлуудыг шалгаж, зөвхөн СЕРВЕР ашиглах кодонд хувиргана.
// Алдаатай файл байвал build зогсоно. Ажиллуулах: npm run check:cases
import { writeFile } from "node:fs/promises";
import { readAllCases } from "../src/lib/cases/read";

const OUT = "src/lib/cases/data.generated.ts";

async function main() {
  const results = await readAllCases();
  if (results.length === 0) console.log("cases/ хавтаст хэрэг алга.");
  let failed = 0;
  for (const r of results) {
    if (r.ok) {
      const d = r.data;
      console.log(`✅ ${r.file} — "${d.title}", ${d.characters.length} дүр, ${d.stages.length} шат`);
    } else {
      failed++;
      console.log(`❌ ${r.file}`);
      for (const e of r.errors) console.log(`   • ${e}`);
    }
  }
  if (failed) process.exit(1);

  const data = results.flatMap((r) => (r.ok ? [r.data] : []));
  await writeFile(
    OUT,
    `// АВТОМАТААР ҮҮСЭВ (scripts/build-cases.ts). Гараар бүү засаарай — cases/*.json-оо засна уу.\n` +
      `// "server-only": энэ файл хөтчийн кодонд орох гэвэл build зогсоно.\n` +
      `import "server-only";\nimport type { Case } from "./schema";\n\n` +
      `export const CASES: Case[] = ${JSON.stringify(data, null, 2)};\n`,
  );
}

main();
