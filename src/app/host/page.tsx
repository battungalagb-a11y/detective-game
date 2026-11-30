import { CasePicker } from "./CasePicker";
import { listCaseSummaries } from "@/lib/cases/server";

// Хост хэргээ сонгох хуудас. Хэргийн жагсаалтыг сервер уншиж,
// зөвхөн нэр, тоглогчийн тоог хөтөч рүү дамжуулна.
export const dynamic = "force-dynamic";

export default async function HostPage() {
  const cases = await listCaseSummaries();
  return (
    <div className="flex flex-col gap-5">
      <header className="pt-4 text-center">
        <h1 className="text-2xl font-bold">Хэрэг сонгох</h1>
        <p className="mt-1 text-muted">Аль хэргийг шийдэх вэ?</p>
      </header>
      <CasePicker cases={cases} />
    </div>
  );
}
