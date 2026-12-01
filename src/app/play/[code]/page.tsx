"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge, ClueList, NightLog, type Clue, type NightLogItem } from "@/components/ClueList";
import { PlayerList } from "@/components/PlayerList";
import { Results } from "@/components/Results";
import { Timer } from "@/components/Timer";
import HouseMap from "@/components/HouseMap";
import { getMap } from "@/lib/maps";
import { portraitsFor } from "@/lib/catalog";
import { RoleCard } from "@/components/RoleCard";
import { BrandBar, Button, Card, Notice } from "@/components/ui";
import { api, ApiFailure, mapTokens, normalizeCode, readStored, storageKeys, votersOf, writeStored, type RoomStatus } from "@/lib/room";
import { useOnResume, usePlayers, useRoomChanges } from "@/lib/usePlayers";

type Me = {
  serverNow: number;
  player: { id: string; name: string };
  room: { id: string; code: string; status: RoomStatus; stage: number; timerEndsAt: string | null };
  character?: { id: string; name: string; publicDescription: string };
  notes?: { stageIndex: number; stageTitle: string; text: string }[];
  publicView?: {
    caseId?: string;
    intro: string;
    stage: { index: number; title: string; total: number };
    characters: { id: string; name: string }[];
    clues: Clue[];
    mode?: "classic" | "nights";
    nightLog?: NightLogItem[];
  };
  fate?: {
    diedRound: number | null;
    detainedRound: number | null;
    ghost: { chosen: string | null; options: { id: string; title: string; text: string }[] } | null;
  } | null;
  vote?: { hasVoted: boolean; myVote: string | null; suspects: { id: string; name: string }[] };
};

// Тоглогчийн утас. Нууц түлхүүрээр серверээс ЗӨВХӨН өөрийн дүрийн мэдээллийг авна.
export default function PlayPage() {
  const code = normalizeCode(useParams<{ code: string }>().code);
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"mine" | "clues" | "map">("mine");
  const [choice, setChoice] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const players = usePlayers(me?.room.id ?? null);

  const load = useCallback(async () => {
    const token = readStored(storageKeys.player(code));
    if (!token) return router.replace(`/join/${code}`);
    try {
      const d = await api<Me>(`/api/rooms/${code}/me`, { headers: { "x-player-token": token } });
      setOffset(d.serverNow - Date.now());
      setMe((prev) => {
        // Шинэ шат нээгдэхэд сэжүүр рүү автоматаар шилжинэ
        if (prev && d.room.stage !== prev.room.stage) setTab("clues");
        return d;
      });
      setError(null);
    } catch (e) {
      if (e instanceof ApiFailure && e.status === 401) {
        writeStored(storageKeys.player(code), null);
        return router.replace(`/join/${code}`);
      }
      setError((e as Error).message);
    }
  }, [code, router]);

  useEffect(() => {
    load();
  }, [load]);
  useRoomChanges(me?.room.id ?? null, load);
  useOnResume(load);

  const sendGhost = async () => {
    if (!choice) return;
    if (!window.confirm("Энэ сэжүүрийг бүгдэд үлдээх үү? Зөвхөн нэг удаа сонгоно.")) return;
    setSending(true);
    try {
      const token = readStored(storageKeys.player(code)) ?? "";
      await api(`/api/rooms/${code}/ghost`, { method: "POST", body: { clueId: choice }, headers: { "x-player-token": token } });
      setChoice(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setSending(false);
  };

  // Зураг дээр "би энд байсан" тэмдэглэх (null = арилгах). Бусад утсанд Realtime-аар шууд харагдана.
  const sendPin = async (room: string | null) => {
    setSending(true);
    try {
      const token = readStored(storageKeys.player(code)) ?? "";
      await api(`/api/rooms/${code}/pin`, { method: "POST", body: { room }, headers: { "x-player-token": token } });
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
    setSending(false);
  };

  const sendVote = async () => {
    if (!choice) return;
    setSending(true);
    try {
      const token = readStored(storageKeys.player(code)) ?? "";
      await api(`/api/rooms/${code}/vote`, { method: "POST", body: { suspectId: choice }, headers: { "x-player-token": token } });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setSending(false);
  };

  if (!me) return error ? <Notice>{error}</Notice> : <p className="m-auto text-muted">Ачаалж байна…</p>;

  const { room } = me;
  const nights = me.publicView?.mode === "nights";
  const isGhost = nights && me.fate?.diedRound != null;
  const cleared = nights && !isGhost && me.fate?.detainedRound != null;
  const names = Object.fromEntries((me.publicView?.characters ?? []).map((c) => [c.id, c.name]));
  const header = (
    <>
      <BrandBar eyebrow={`ӨРӨӨ ${room.code}`} />
      <div className="flex items-center justify-between text-sm text-muted">
        <span>{me.player.name}</span>
        {room.status === "playing" && <Timer endsAt={room.timerEndsAt} offset={offset} size="sm" />}
      </div>
    </>
  );

  // ---------- Лобби ----------
  if (room.status === "lobby" || !me.character || !me.publicView) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <Card className="text-center">
          <div className="mx-auto mb-3 h-3 w-3 animate-pulse rounded-full bg-accent" />
          <p>Хост тоглоомыг эхлүүлэхийг хүлээж байна…</p>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Тоглогчид ({players.length})</h2>
          <PlayerList players={players} meId={me.player.id} />
        </Card>
      </div>
    );
  }

  // ---------- Тайлал ----------
  if (room.status === "finished") {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <Results code={room.code} myVote={me.vote?.myVote ?? null} />
      </div>
    );
  }

  // ---------- Санал хураалт ----------
  if (room.status === "voting") {
    const voters = nights ? votersOf(players) : players;
    const voted = voters.filter((p) => p.has_voted).length;
    if (isGhost) {
      return (
        <div className="flex flex-col gap-5">
          {header}
          <Card className="text-center">
            <p className="text-4xl">👻</p>
            <p className="mt-2 text-lg font-semibold">Та сүнс болсон тул санал өгөхгүй</p>
            <p className="mt-4 text-muted">Амьд хүмүүс санал өгч байна… {voted} / {voters.length}</p>
          </Card>
        </div>
      );
    }
    if (me.vote?.hasVoted) {
      const mine = me.vote.suspects.find((s) => s.id === me.vote!.myVote);
      return (
        <div className="flex flex-col gap-5">
          {header}
          <Card className="text-center">
            <p className="text-4xl">✅</p>
            <p className="mt-2 text-lg font-semibold">Таны санал хүлээн авлаа</p>
            {mine && <p className="mt-1 text-muted">Та {mine.name}-г сонгосон</p>}
            <p className="mt-4 text-muted">Бусдыг хүлээж байна… {voted} / {voters.length}</p>
          </Card>
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-5">
        {header}
        <Card className="text-center">
          <p className="text-4xl">🗳</p>
          <h1 className="mt-2 text-2xl font-bold">{nights ? "Хэнийг түгжих вэ?" : "Гэмт этгээд хэн бэ?"}</h1>
          <p className="mt-1 text-sm text-muted">
            {nights
              ? "Олонхын сонгосон хүнийг вагоны даргад хүлээлгэн өгнө. Буруу бол шөнө дахин хүн алагдана. Таны санал нууц."
              : "Таны санал нууц. Хэн хэнийг сонгосныг хэн ч харахгүй."}
          </p>
        </Card>
        <ul className="space-y-2" role="radiogroup">
          {me.vote?.suspects.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                role="radio"
                aria-checked={choice === s.id}
                onClick={() => setChoice(s.id)}
                className={`flex h-14 w-full items-center justify-between rounded-2xl border px-4 text-lg ${
                  choice === s.id ? "border-accent bg-accent/10" : "border-border bg-surface"
                }`}
              >
                {s.name}
                {s.id === me.character!.id && <span className="text-xs text-muted">(та)</span>}
              </button>
            </li>
          ))}
        </ul>
        <Button onClick={sendVote} disabled={!choice || sending}>
          {sending ? "Илгээж байна…" : "Санал өгөх"}
        </Button>
        {error && <Notice>{error}</Notice>}
      </div>
    );
  }

  // ---------- Шатууд ----------
  const pv = me.publicView;
  const map = getMap(pv.caseId);
  const portraits = portraitsFor(pv.caseId);
  const tabs = [
    ["mine", "🔒 Нууц"],
    ["clues", `🔎 Сэжүүр (${pv.clues.length})`],
    ...(map ? [["map", "🗺 Байршил"]] : []),
  ] as ["mine" | "clues" | "map", string][];
  return (
    <div className="flex flex-col gap-4">
      {header}
      <RoleCard name={me.character.name} description={me.character.publicDescription} portrait={portraits[me.character.name]}>
        <p className="mt-3 text-sm">
          {nights ? "Өдөр" : "Шат"} {pv.stage.index + 1} / {pv.stage.total}: <b>{pv.stage.title}</b>
        </p>
      </RoleCard>

      {isGhost && me.fate?.ghost && (
        <Card className="border-accent/60">
          <p className="text-3xl">👻</p>
          <h2 className="mt-1 text-lg font-bold">Та алагдлаа</h2>
          <p className="mt-1 text-sm text-muted">
            Та тоглоомоос гарахгүй. Сүнс болж ярилцлагад оролцоно, гэхдээ санал өгөхгүй.
          </p>
          {me.fate.ghost.chosen ? (
            <p className="mt-3 text-sm">Таны үлдээсэн сэжүүр бүгдэд харагдаж байна.</p>
          ) : (
            <>
              <p className="mt-3 text-sm font-semibold">Бүгдэд нэг сэжүүр үлдээнэ үү:</p>
              <ul className="mt-2 space-y-2" role="radiogroup">
                {me.fate.ghost.options.map((g) => (
                  <li key={g.id}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={choice === g.id}
                      onClick={() => setChoice(g.id)}
                      className={`w-full rounded-xl border p-3 text-left text-sm leading-relaxed ${
                        choice === g.id ? "border-accent bg-accent/10" : "border-border bg-background"
                      }`}
                    >
                      {g.text}
                    </button>
                  </li>
                ))}
              </ul>
              <Button className="mt-3" onClick={sendGhost} disabled={!choice || sending}>
                {sending ? "Илгээж байна…" : "Сэжүүр үлдээх"}
              </Button>
            </>
          )}
        </Card>
      )}
      {cleared && (
        <Card className="text-sm text-green-400">
          ✓ Таныг түгжсэн шөнө өөр хүн алагдсан тул та цагаатгагдлаа. Таныг дахин сонгох боломжгүй.
        </Card>
      )}
      {error && <Notice>{error}</Notice>}

      <div className={`grid ${map ? "grid-cols-3" : "grid-cols-2"} gap-1 rounded-2xl bg-surface p-1`} role="tablist">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`h-11 rounded-xl text-[13px] font-semibold ${tab === k ? "bg-accent text-white" : "text-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "mine" ? (
        <Card>
          <p className="mb-3 text-xs text-muted">Үүнийг зөвхөн та харж байна.</p>
          {me.notes && me.notes.length > 0 ? (
            <ul className="space-y-3">
              {[...me.notes].reverse().map((n) => (
                <li key={n.stageIndex} className="rounded-xl bg-background p-3">
                  <p className="flex items-center gap-2 text-xs text-muted">
                    {n.stageTitle}
                    {n.stageIndex === pv.stage.index && <Badge>Шинэ</Badge>}
                  </p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed">{n.text}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Энэ шатанд танд хувийн мэдээлэл алга.</p>
          )}
        </Card>
      ) : tab === "map" && map ? (
        <Card>
          <h2 className="mb-3 text-xl font-black">{map.title}</h2>
          <HouseMap
            map={map}
            tokens={mapTokens(players, names, me.player.id, portraits)}
            clues={pv.clues}
            currentStage={pv.stage.index}
            onPin={sendPin}
            myRoomId={players.find((p) => p.id === me.player.id)?.map_room ?? null}
            pinBusy={sending}
          />
        </Card>
      ) : (
        <Card>
          {pv.stage.index === 0 && <p className="mb-4 text-sm leading-relaxed text-muted">{pv.intro}</p>}
          {pv.nightLog && pv.nightLog.length > 0 && (
            <div className="mb-4">
              <NightLog items={pv.nightLog} />
            </div>
          )}
          <ClueList clues={pv.clues} currentStage={pv.stage.index} />
        </Card>
      )}

      <Card>
        <h2 className="mb-3 font-semibold">Тоглогчид</h2>
        <PlayerList players={players} meId={me.player.id} characterNames={names} />
      </Card>
    </div>
  );
}
