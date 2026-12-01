"use client";
import { useEffect, useState } from "react";
import { Card, Notice } from "@/components/ui";
import { api } from "@/lib/room";

type ResultsData = {
  title: string;
  culprit: { id: string; name: string };
  motive: string;
  method: string;
  explanation: string;
  totalVotes: number;
  tally: { suspectId: string; name: string; votes: number }[];
  nights: {
    outcome: "caught" | "escaped";
    ending: string | null;
    rounds: { day: number; accused: string | null; correct: boolean; victim: string | null; votes: number }[];
  } | null;
  characters: {
    id: string; name: string; playedBy: string | null; died?: boolean;
    secrets: { stageTitle: string; text: string }[];
  }[];
};

// Тайлал: дүн, алуурчин, тайлбар, хүн бүрийн нууц. Хост болон бүх утсан дээр ижил.
export function Results({ code, myVote }: { code: string; myVote?: string | null }) {
  const [data, setData] = useState<ResultsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<ResultsData>(`/api/rooms/${code}/results`).then(setData).catch((e) => setError(e.message));
  }, [code]);

  if (error) return <Notice>{error}</Notice>;
  if (!data) return <p className="py-8 text-center text-muted">Тайлал ачаалж байна…</p>;

  const max = Math.max(1, ...data.tally.map((t) => t.votes));
  const guessedRight = myVote === data.culprit.id;

  const n = data.nights;
  return (
    <div className="flex flex-col gap-5">
      {n && (
        <Card className={`text-center ${n.outcome === "caught" ? "border-green-500/60" : "border-red-500/60"}`}>
          <p className="text-4xl">{n.outcome === "caught" ? "🎉" : "🚂"}</p>
          <p className={`mt-2 text-2xl font-bold ${n.outcome === "caught" ? "text-green-400" : "text-red-300"}`}>
            {n.outcome === "caught"
              ? n.rounds.length <= 1 ? "Та бүгд хожлоо!" : `Алуурчныг ${n.rounds.length}-р өдөр барьлаа`
              : "Алуурчин зугтлаа"}
          </p>
          {n.ending && <p className="mt-3 leading-relaxed text-muted">{n.ending}</p>}
        </Card>
      )}
      <Card className="border-accent text-center">
        <p className="text-sm uppercase tracking-widest text-muted">Гэмт этгээд</p>
        <p className="mt-2 text-4xl font-bold text-highlight">{data.culprit.name}</p>
        {myVote !== undefined && (
          <p className={`mt-3 font-semibold ${guessedRight ? "text-green-400" : "text-red-300"}`}>
            {myVote === null ? "Та санал өгөөгүй" : guessedRight ? "🎉 Та зөв таалаа!" : "Та буруу таалаа"}
          </p>
        )}
      </Card>

      {n && n.rounds.length > 0 && (
        <Card>
          <h2 className="mb-3 font-semibold">Өдөр бүрийн дүн</h2>
          <ul className="space-y-2 text-sm leading-relaxed">
            {n.rounds.map((r) => (
              <li key={r.day} className="rounded-xl bg-background p-3">
                <span className="text-xs text-muted">{r.day}-р өдөр ({r.votes} санал): </span>
                {r.accused ? <>{r.correct ? "✅" : "❌"} <b>{r.accused}</b>-г түгжсэн.</> : "Санал тэнцсэн."}
                {r.victim && <> Шөнө <b>{r.victim}</b> алагдсан.</>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 font-semibold">{n ? "Сүүлийн санал хураалт" : "Санал хураалтын дүн"} ({data.totalVotes} санал)</h2>
        <ul className="space-y-2">
          {data.tally.map((t) => (
            <li key={t.suspectId}>
              <div className="flex justify-between text-sm">
                <span className={t.suspectId === data.culprit.id ? "font-semibold text-highlight" : ""}>{t.name}</span>
                <span className="tabular-nums text-muted">{t.votes}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-background">
                <div
                  className={`h-full rounded-full ${t.suspectId === data.culprit.id ? "bg-accent" : "bg-muted/60"}`}
                  style={{ width: `${(t.votes / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Тайлал</h2>
        <dl className="space-y-3 leading-relaxed">
          <div><dt className="text-sm text-muted">Сэдэл</dt><dd>{data.motive}</dd></div>
          <div><dt className="text-sm text-muted">Хэрхэн үйлдсэн</dt><dd>{data.method}</dd></div>
          <div><dt className="text-sm text-muted">Яагаад</dt><dd className="whitespace-pre-line">{data.explanation}</dd></div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Хүн бүрийн нууц</h2>
        <ul className="space-y-4">
          {data.characters.map((ch) => (
            <li key={ch.id}>
              <p className="font-semibold">
                {ch.name}
                {ch.playedBy && <span className="font-normal text-muted"> · {ch.playedBy}</span>}
                {ch.id === data.culprit.id && <span className="ml-2 text-highlight">🔪</span>}
                {ch.died && <span className="ml-2">👻</span>}
              </p>
              <ul className="mt-1 space-y-1">
                {ch.secrets.map((s, i) => (
                  <li key={i} className="whitespace-pre-line rounded-lg bg-background p-2 text-sm leading-relaxed">
                    <span className="text-xs text-muted">{s.stageTitle}: </span>
                    {s.text}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
