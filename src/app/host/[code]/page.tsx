"use client";
import { QRCodeSVG } from "qrcode.react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ClueList, NightLog, type Clue, type NightLogItem } from "@/components/ClueList";
import { PlayerList } from "@/components/PlayerList";
import { Results } from "@/components/Results";
import { Timer } from "@/components/Timer";
import HouseMap from "@/components/HouseMap";
import { getMap } from "@/lib/maps";
import { portraitsFor } from "@/lib/catalog";
import { BrandBar, Button, Card, Eyebrow, LinkButton, Notice } from "@/components/ui";
import { api, mapTokens, normalizeCode, readStored, storageKeys, votersOf, type RoomStatus } from "@/lib/room";
import { useOnResume, usePlayers, useRoomChanges } from "@/lib/usePlayers";

type HostData = {
  serverNow: number;
  room: {
    roomId: string; code: string; status: RoomStatus; stage: number;
    minPlayers: number; maxPlayers: number; timerEndsAt: string | null;
  };
  caseTitle: string;
  characters: { id: string; name: string }[];
  caseMode?: "classic" | "nights";
  publicView: {
    caseId?: string; intro: string; stage: { index: number; title: string; total: number }; clues: Clue[];
    mode?: "classic" | "nights"; nightLog?: NightLogItem[];
  } | null;
};

const TIMER_PRESETS = [3, 5, 10];

// Хостын (нийтийн) дэлгэц: QR → шат удирдах, цаг хэмжигч → санал хураалт → тайлал
export default function HostRoomPage() {
  const code = normalizeCode(useParams<{ code: string }>().code);
  const [data, setData] = useState<HostData | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState("");
  const players = usePlayers(data?.room.roomId ?? null);

  const load = useCallback(async () => {
    const token = readStored(storageKeys.host(code));
    if (!token) return setError("Энэ төхөөрөмж энэ өрөөний хост биш байна.");
    try {
      const d = await api<HostData>(`/api/rooms/${code}/host`, { headers: { "x-host-token": token } });
      setOffset(d.serverNow - Date.now());
      setData(d);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [code]);

  useEffect(() => {
    setOrigin(window.location.origin);
    load();
  }, [load]);
  useRoomChanges(data?.room.roomId ?? null, load);
  useOnResume(load);

  const act = async (path: string, body?: unknown, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const token = readStored(storageKeys.host(code)) ?? "";
      await api(`/api/rooms/${code}/${path}`, { method: "POST", body, headers: { "x-host-token": token } });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  if (error && !data) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-4">
        <Notice>{error}</Notice>
        <LinkButton href="/" variant="secondary">Шинэ өрөө нээх</LinkButton>
      </div>
    );
  }
  if (!data) return <p className="m-auto text-muted">Ачаалж байна…</p>;

  const { room, publicView } = data;
  const names = Object.fromEntries(data.characters.map((c) => [c.id, c.name]));
  const enough = players.length >= room.minPlayers;
  const range = room.minPlayers === room.maxPlayers ? `${room.minPlayers}` : `${room.minPlayers}–${room.maxPlayers}`;
  const nights = data.caseMode === "nights";
  const voters = nights ? votersOf(players) : players;
  const voted = voters.filter((p) => p.has_voted).length;
  const isLastStage = publicView ? publicView.stage.index + 1 >= publicView.stage.total : false;
  const day = publicView ? publicView.stage.index + 1 : 1;
  const map = getMap(publicView?.caseId);

  return (
    <div className="flex flex-col gap-5">
      <BrandBar eyebrow={`ӨРӨӨ ${room.code}`} />
      <h1 className="text-3xl font-black leading-tight">{data.caseTitle}</h1>
      {error && <Notice>{error}</Notice>}

      {/* ---------- Лобби ---------- */}
      {room.status === "lobby" && (
        <>
          <Card className="flex flex-col items-center gap-4 text-center">
            <Eyebrow>Утсаараа уншуулж нэгдээрэй</Eyebrow>
            <div className="border-t-4 border-accent bg-white p-4">
              {origin && <QRCodeSVG value={`${origin}/join/${room.code}`} size={220} />}
            </div>
            <div>
              <p className="text-sm text-muted">Өрөөний код</p>
              <p className="font-serif text-5xl font-black tracking-[0.3em] text-gold">{room.code}</p>
            </div>
          </Card>
          <Card>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="font-semibold">Тоглогчид</h2>
              <span className={`text-sm ${enough ? "text-highlight" : "text-muted"}`}>{players.length} / {range}</span>
            </div>
            <PlayerList players={players} />
          </Card>
          <Button onClick={() => act("start")} disabled={!enough || busy}>
            {busy ? "Эхлүүлж байна…" : enough ? "Тоглоом эхлүүлэх" : `Дор хаяж ${room.minPlayers} тоглогч хэрэгтэй`}
          </Button>
        </>
      )}

      {/* ---------- Шатууд ---------- */}
      {room.status === "playing" && publicView && (
        <>
          <Card className="text-center">
            <p className="text-sm text-muted">
              {nights ? "Өдөр" : "Шат"} {publicView.stage.index + 1} / {publicView.stage.total}
            </p>
            <h1 className="mt-1 text-2xl font-bold">{publicView.stage.title}</h1>
            {nights && publicView.stage.index === 0 && (
              <p className="mt-3 text-left text-sm leading-relaxed text-muted">{publicView.intro}</p>
            )}
          </Card>

          {nights && publicView.nightLog && publicView.nightLog.length > 0 && (
            <Card>
              <h2 className="mb-3 font-semibold">🌙 Шөнийн мэдээ</h2>
              <NightLog items={publicView.nightLog.slice(-1)} />
            </Card>
          )}

          <Card className="flex flex-col gap-4">
            <h2 className="font-semibold">Хэлэлцүүлэг</h2>
            {room.timerEndsAt ? (
              <>
                <Timer endsAt={room.timerEndsAt} offset={offset} />
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" disabled={busy} onClick={() => {
                    const left = Math.max(0, new Date(room.timerEndsAt!).getTime() - (Date.now() + offset));
                    act("timer", { seconds: Math.ceil(left / 1000) + 60 });
                  }}>+1 мин</Button>
                  <Button variant="secondary" disabled={busy} onClick={() => act("timer", { seconds: 0 })}>Зогсоох</Button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {TIMER_PRESETS.map((m) => (
                  <Button key={m} variant="secondary" disabled={busy} onClick={() => act("timer", { seconds: m * 60 })}>
                    {m} мин
                  </Button>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Нийтийн сэжүүр</h2>
            <ClueList clues={publicView.clues} currentStage={publicView.stage.index} />
          </Card>

          {map && (
            <Card>
              <h2 className="mb-3 font-semibold">Хэргийн газар: {map.title}</h2>
              {map.placeTimeLabel && (
                <p className="mb-3 text-sm text-muted">{map.placeTimeLabel} хэн хаана байснаа утсаараа тэмдэглэнэ.</p>
              )}
              <HouseMap
                map={map}
                tokens={mapTokens(players, names, undefined, portraitsFor(publicView.caseId))}
                clues={publicView.clues}
                currentStage={publicView.stage.index}
              />
            </Card>
          )}

          <Card>
            <h2 className="mb-3 font-semibold">Тоглогчид</h2>
            <PlayerList players={players} characterNames={names} />
          </Card>

          <Button
            disabled={busy}
            onClick={() =>
              act("advance", undefined, nights
                ? `${day}-р өдрийн санал хураалтыг эхлүүлэх үү? Олонхын сонгосон хүнийг түгжинэ.`
                : isLastStage
                ? "Санал хураалтыг эхлүүлэх үү? Дахин шат руу буцах боломжгүй."
                : "Дараагийн шат руу шилжих үү? Бүх утсан дээр шинэ сэжүүр гарна.")
            }
          >
            {nights || isLastStage ? "🗳 Санал хураалт эхлүүлэх" : "Дараагийн шат →"}
          </Button>
        </>
      )}

      {/* ---------- Санал хураалт ---------- */}
      {room.status === "voting" && (
        <>
          <Card className="text-center">
            <p className="text-4xl">🗳</p>
            <h1 className="mt-2 text-2xl font-bold">{nights ? `${day}-р өдрийн санал хураалт` : "Санал хураалт"}</h1>
            <p className="mt-1 text-muted">
              {nights
                ? "Хэнийг вагоны даргад хүлээлгэн өгөх вэ? Сүнснүүд санал өгөхгүй."
                : "Хүн бүр утсаараа нууцаар санал өгч байна"}
            </p>
            <p className="mt-4 text-5xl font-bold tabular-nums text-highlight">{voted} / {voters.length}</p>
          </Card>
          <Card>
            <ul className="space-y-2">
              {voters.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-xl bg-background px-4 py-3">
                  <span>{p.name}</span>
                  <span className={p.has_voted ? "text-green-400" : "text-muted"}>
                    {p.has_voted ? "✓ Өгсөн" : "Хүлээж байна…"}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Button variant="secondary" disabled={busy}
            onClick={() => act("finish", undefined, "Санал өгөөгүй хүмүүсийг хүлээхгүйгээр дүнг гаргах уу?")}>
            Санал хураалтыг хаах
          </Button>
        </>
      )}

      {/* ---------- Тайлал ---------- */}
      {room.status === "finished" && (
        <>
          <Results code={room.code} />
          <LinkButton href="/" variant="secondary">Шинэ тоглоом</LinkButton>
        </>
      )}
    </div>
  );
}
