// Дүр шалгах хуудас: localhost:3000/preview
// Хэрэг, тоглогчийн тоо, дүр, шат сонгоход тухайн дүрийн утсан дээр юу харагдахыг нэг дор харуулна.
// Олон хаягаар нэвтрэх, өрөө нээх шаардлагагүй. Supabase-д юу ч бичихгүй.
//
// АНХААР: бүх дүрийн нууцыг харуулдаг тул ЗӨВХӨН компьютер дээр (npm run dev) ажиллана.
// Интернэт дэх сайт дээр (production build) энэ хуудас 404 буцаана.
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, ClueList } from "@/components/ClueList";
import PreviewMap from "./PreviewMap";
import { BrandBar, Card, Eyebrow } from "@/components/ui";
import {
  getClassicSetup,
  getNightsSetup,
  getPlayableCharacters,
  getPrivateView,
  getPublicView,
  getStageCount,
  isNightsCase,
  listCaseSummaries,
} from "@/lib/cases/server";
import { getMap } from "@/lib/maps";
import { portraitsFor } from "@/lib/catalog";
import { RoleCard } from "@/components/RoleCard";

export const dynamic = "force-dynamic";

type Search = { case?: string; n?: string; char?: string; stage?: string };

// Тоглогчийн тоогоор аль дүрүүд тоглогдохыг тоглоом эхлэхтэй адил тооцно (санамсаргүйгүйгээр)
async function charactersInPlay(caseId: string, n: number) {
  if (await isNightsCase(caseId)) {
    const s = await getNightsSetup(caseId);
    return [...s.required, ...s.optional].slice(0, Math.max(n, s.required.length));
  }
  const s = await getClassicSetup(caseId);
  return [...s.required, ...(s.ordered ?? s.optional)].slice(0, Math.max(n, s.required.length));
}

export default async function PreviewPage({ searchParams }: { searchParams: Promise<Search> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const q = await searchParams;

  const cases = await listCaseSummaries();
  const c = cases.find((x) => x.id === q.case) ?? cases.find((x) => x.id !== "example") ?? cases[0];
  const n = Math.min(c.maxPlayers, Math.max(c.minPlayers, Number(q.n) || c.minPlayers));
  const stageCount = await getStageCount(c.id);
  const stage = Math.min(stageCount - 1, Math.max(0, (Number(q.stage) || 1) - 1));
  const all = await getPlayableCharacters(c.id);
  const inPlay = await charactersInPlay(c.id, n);
  const charId = inPlay.includes(q.char ?? "") ? q.char! : inPlay[0];

  const [pub, priv] = await Promise.all([
    getPublicView(c.id, stage, undefined, inPlay),
    getPrivateView(c.id, charId, stage),
  ]);
  const map = getMap(c.id);
  const portraits = portraitsFor(c.id);
  const nights = pub.mode === "nights";

  const href = (p: Partial<Search>) => {
    const s = new URLSearchParams({ case: c.id, n: String(n), char: charId, stage: String(stage + 1), ...p });
    return `/preview?${s}`;
  };
  const chip = (on: boolean) =>
    `inline-flex h-10 items-center border px-3 text-[12px] font-extrabold uppercase tracking-[0.12em] ${
      on ? "border-accent bg-accent/15 text-foreground" : "border-border text-muted"
    }`;

  return (
    <div className="flex flex-col gap-5 pb-10">
      <BrandBar eyebrow="ДҮР ШАЛГАХ" />
      <p className="text-sm text-muted">
        Зөвхөн таны компьютер дээр харагдана. Тоглогчийн утсан дээр яг ийм мэдээлэл гарна.
      </p>

      {/* ---------- Сонголтууд ---------- */}
      <Card className="flex flex-col gap-4">
        <div>
          <Eyebrow>Хэрэг</Eyebrow>
          <div className="mt-2 flex flex-wrap gap-2">
            {cases.map((x) => (
              <Link key={x.id} href={`/preview?case=${x.id}`} className={chip(x.id === c.id)}>
                {x.id}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <Eyebrow>Тоглогчийн тоо</Eyebrow>
          <div className="mt-2 flex flex-wrap gap-2">
            {Array.from({ length: c.maxPlayers - c.minPlayers + 1 }, (_, i) => c.minPlayers + i).map((k) => (
              <Link key={k} href={href({ n: String(k) })} className={chip(k === n)}>
                {k}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <Eyebrow>{nights ? "Өдөр" : "Шат"}</Eyebrow>
          <div className="mt-2 flex flex-wrap gap-2">
            {Array.from({ length: stageCount }, (_, i) => (
              <Link key={i} href={href({ stage: String(i + 1) })} className={chip(i === stage)}>
                {i + 1}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <Eyebrow>Дүр</Eyebrow>
          <div className="mt-2 flex flex-wrap gap-2">
            {all.map((ch) =>
              inPlay.includes(ch.id) ? (
                <Link key={ch.id} href={href({ char: ch.id })} className={chip(ch.id === charId)}>
                  {ch.name}
                </Link>
              ) : (
                <span key={ch.id} className={`${chip(false)} opacity-40 line-through`} title="Энэ тоглогчийн тоонд тоглогдохгүй">
                  {ch.name}
                </span>
              ),
            )}
          </div>
          <p className="mt-2 text-xs text-muted">Зураастай дүр энэ тоглогчийн тоонд тоглогдохгүй. Мэдүүлэг нь сэжүүрт гарна.</p>
        </div>
      </Card>

      {/* ---------- Утасны дэлгэц ---------- */}
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Тоглогчийн утас</span>
        <span>{c.title}</span>
      </div>

      <RoleCard name={priv.character.name} description={priv.character.publicDescription} portrait={portraits[priv.character.name]}>
        <p className="mt-3 text-sm">
          {nights ? "Өдөр" : "Шат"} {pub.stage.index + 1} / {pub.stage.total}: <b>{pub.stage.title}</b>
        </p>
      </RoleCard>

      <section className="flex flex-col gap-2">
        <Eyebrow>🔒 Нууц</Eyebrow>
        <Card>
          <p className="mb-3 text-xs text-muted">Үүнийг зөвхөн энэ дүрийн тоглогч харна.</p>
          {priv.notes.length > 0 ? (
            <ul className="space-y-3">
              {[...priv.notes].reverse().map((note) => (
                <li key={note.stageIndex} className="bg-background p-3">
                  <p className="flex items-center gap-2 text-xs text-muted">
                    {note.stageTitle}
                    {note.stageIndex === pub.stage.index && <Badge>Шинэ</Badge>}
                  </p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed">{note.text}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Энэ шатанд хувийн мэдээлэл алга.</p>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-2">
        <Eyebrow>🔎 Сэжүүр ({pub.clues.length})</Eyebrow>
        <Card>
          {pub.stage.index === 0 && <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-muted">{pub.intro}</p>}
          <ClueList clues={pub.clues} currentStage={pub.stage.index} />
        </Card>
      </section>

      {map && (
        <section className="flex flex-col gap-2">
          <Eyebrow>🗺 Байршил</Eyebrow>
          <Card>
            <h2 className="mb-3 text-xl font-black">{map.title}</h2>
            <p className="mb-3 text-xs text-muted">
              Туршилт: өрөө дээр дараад &quot;Би энд байсан&quot; товчийг дарж үзээрэй. Бусад хоёр дүрийн тэмдэглэгээ жишээ.
              Тоглоом дээр бол бүх утсанд зэрэг харагдана.
            </p>
            <PreviewMap
              key={`${c.id}-${charId}`}
              map={map}
              me={priv.character.name}
              portraits={portraits}
              clues={pub.clues}
              currentStage={pub.stage.index}
              others={all
                .filter((ch) => ch.id !== charId && inPlay.includes(ch.id))
                .slice(0, 2)
                .map((ch, i) => {
                  const rooms = map.floors[0].rooms.filter((r) => r.kind === "room");
                  return { name: ch.name, roomId: rooms[(i * 3 + 1) % rooms.length].id };
                })}
            />
          </Card>
        </section>
      )}
    </div>
  );
}
