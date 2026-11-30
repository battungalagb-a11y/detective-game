"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PlayerList } from "@/components/PlayerList";
import { Card, Notice } from "@/components/ui";
import { api, ApiFailure, normalizeCode, readStored, storageKeys, writeStored } from "@/lib/room";
import { useOnResume, usePlayers, useRoomChanges } from "@/lib/usePlayers";

type Me = {
  player: { id: string; name: string };
  room: { id: string; code: string; status: string; stage: number };
  character?: { id: string; name: string; publicDescription: string };
  notes?: { stageTitle: string; text: string }[];
  publicView?: {
    title: string;
    intro: string;
    stage: { index: number; title: string; total: number };
    characters: { id: string; name: string }[];
    clues: { id: string; title: string; text: string; stageTitle: string }[];
    npcStatements: { characterId: string; name: string; text: string; stageTitle: string }[];
  };
};

// Тоглогчийн утас. Нууц түлхүүрээр серверээс ЗӨВХӨН өөрийн дүрийн мэдээллийг авна.
export default function PlayPage() {
  const code = normalizeCode(useParams<{ code: string }>().code);
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const players = usePlayers(me?.room.id ?? null);

  const load = useCallback(async () => {
    const token = readStored(storageKeys.player(code));
    if (!token) return router.replace(`/join/${code}`);
    try {
      setMe(await api<Me>(`/api/rooms/${code}/me`, { headers: { "x-player-token": token } }));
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

  if (!me) return error ? <Notice>{error}</Notice> : <p className="m-auto text-muted">Ачаалж байна…</p>;

  const names = Object.fromEntries((me.publicView?.characters ?? []).map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-5">
      <div className="text-center">
        <p className="text-sm text-muted">Өрөө {me.room.code} · {me.player.name}</p>
      </div>

      {me.room.status === "lobby" || !me.character ? (
        <Card className="text-center">
          <div className="mx-auto mb-3 h-3 w-3 animate-pulse rounded-full bg-accent" />
          <p>Хост тоглоомыг эхлүүлэхийг хүлээж байна…</p>
        </Card>
      ) : (
        <>
          <Card className="border-accent/60">
            <p className="text-xs uppercase tracking-widest text-accent">Таны дүр</p>
            <h1 className="mt-1 text-2xl font-bold">{me.character.name}</h1>
            <p className="mt-2 text-muted">{me.character.publicDescription}</p>
          </Card>

          {me.notes && me.notes.length > 0 && (
            <Card>
              <h2 className="mb-3 font-semibold">🔒 Зөвхөн танд</h2>
              <ul className="space-y-3">
                {me.notes.map((n, i) => (
                  <li key={i} className="rounded-xl bg-background p-3">
                    <p className="text-xs text-muted">{n.stageTitle}</p>
                    <p className="mt-1 leading-relaxed">{n.text}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {me.publicView && (
            <Card>
              <h2 className="font-semibold">{me.publicView.stage.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{me.publicView.intro}</p>
            </Card>
          )}
        </>
      )}

      <Card>
        <h2 className="mb-3 font-semibold">Тоглогчид ({players.length})</h2>
        <PlayerList players={players} meId={me.player.id} characterNames={names} />
      </Card>
    </div>
  );
}
