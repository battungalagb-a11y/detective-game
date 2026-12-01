import SphereSelector from "@/components/SphereSelector";
import { CASES, COMING_SOON } from "@/lib/catalog";
import { listCaseSummaries } from "@/lib/cases/server";

// Нүүр хуудас: эргэлддэг бөмбөрцгөөс хэрэг сонгож өрөө нээнэ, эсвэл кодоор нэгдэнэ.
// Аль хэрэг тоглох боломжтойг сервер cases/*.json-оос шалгаж, зөвхөн id-г дамжуулна.
export const dynamic = "force-dynamic";

export default async function Home() {
  const playable = (await listCaseSummaries()).map((c) => c.id);
  return <SphereSelector cases={CASES} comingSoon={COMING_SOON} playable={playable} />;
}
