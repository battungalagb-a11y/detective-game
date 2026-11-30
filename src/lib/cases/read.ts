// cases/ хавтаснаас JSON файлуудыг уншиж, дүрэмд таарч буйг шалгана.
// Анхаар: энэ файлыг зөвхөн сервер (эсвэл шалгах скрипт) ашиглана.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { caseSchema, type Case } from "./schema";

export const CASES_DIR = path.join(process.cwd(), "cases");

export type CaseLoadResult =
  | { ok: true; file: string; data: Case }
  | { ok: false; file: string; errors: string[] };

export async function listCaseFiles(dir = CASES_DIR) {
  const names = await readdir(dir).catch(() => [] as string[]);
  return names.filter((n) => n.endsWith(".json") && !n.startsWith("_")).sort();
}

export async function readCaseFile(file: string, dir = CASES_DIR): Promise<CaseLoadResult> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path.join(dir, file), "utf8"));
  } catch (e) {
    return { ok: false, file, errors: [`JSON бичиглэл буруу: ${(e as Error).message}`] };
  }
  const parsed = caseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      file,
      errors: parsed.error.issues.map((i) => `${i.path.join(".") || "(үндэс)"}: ${i.message}`),
    };
  }
  const expectedId = file.replace(/\.json$/, "");
  if (parsed.data.id !== expectedId) {
    return { ok: false, file, errors: [`id ("${parsed.data.id}") файлын нэртэй ("${expectedId}") ижил байх ёстой`] };
  }
  return { ok: true, file, data: parsed.data };
}

export async function readAllCases(dir = CASES_DIR) {
  return Promise.all((await listCaseFiles(dir)).map((f) => readCaseFile(f, dir)));
}
