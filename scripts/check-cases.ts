// cases/ доторх бүх хэргийг шалгаад алдааг монголоор хэвлэнэ.
// Ажиллуулах: npm run check:cases
import { readAllCases } from "../src/lib/cases/read";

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
process.exit(failed ? 1 : 0);
}

main();
