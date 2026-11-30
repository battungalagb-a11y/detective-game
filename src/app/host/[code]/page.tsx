"use client";
import { QRCodeSVG } from "qrcode.react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PlayerList } from "@/components/PlayerList";
import { Button, Card, LinkButton, Notice } from "@/components/ui";
import { api, normalizeCode, readStored, storageKeys } from "@/lib/room";
import { useOnResume, usePlayers, useRoomChanges } from "@/lib/usePlayers";

type HostData = {
  room: { roomId: string; code: string; status: string; minPlayers: number; maxPlayers: number };
  caseTitle: string;
  characters: { id: string; name: string }[];
};

// Хостын өрөө: QR код, 4 үсэгтэй код, нэгдсэн тоглогчид (бодит цагт)
export default function HostRoomPage() {
  const code = normalizeCode(useParams<{ code: string }>().code);
  const [data, setData] = useState<HostData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [origin, setOrigin] = useState("");
  const players = usePlayers(data?.room.roomId ?? null);

  const load = useCallback(async () => {
    const token = readStored(storageKeys.host(code));
    if (!token) return setError("Энэ төхөөрөмж энэ өрөөний хост биш байна.");
    try {
      setData(await api<HostData>(`/api/rooms/${code}/host`, { headers: { "x-host-token": token } }));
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

  const start = async () => {
    setStarting(true);
    try {
      const token = readStored(storageKeys.host(code)) ?? "";
      await api(`/api/rooms/${code}/start`, { method: "POST", headers: { "x-host-token": token } });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setStarting(false);
  };

  if (error && !data) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-4">
        <Notice>{error}</Notice>
        <LinkButton href="/host" variant="secondary">Шинэ өрөө нээх</LinkButton>
      </div>
    );
  }
  if (!data) return <p className="m-auto text-muted">Ачаалж байна…</p>;

  const { room } = data;
  const names = Object.fromEntries(data.characters.map((c) => [c.id, c.name]));
  const enough = players.length >= room.minPlayers;
  const range = room.minPlayers === room.maxPlayers ? `${room.minPlayers}` : `${room.minPlayers}–${room.maxPlayers}`;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-center text-sm text-muted">{data.caseTitle}</p>

      {room.status === "lobby" && (
        <Card className="flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-muted">Утсаараа уншуулж нэгдээрэй</p>
          <div className="rounded-2xl bg-white p-4">
            {origin && <QRCodeSVG value={`${origin}/join/${room.code}`} size={220} />}
          </div>
          <div>
            <p className="text-sm text-muted">Өрөөний код</p>
            <p className="text-5xl font-bold tracking-[0.3em] text-accent">{room.code}</p>
          </div>
        </Card>
      )}

      <Card>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-semibold">Тоглогчид</h2>
          <span className={`text-sm ${enough ? "text-accent" : "text-muted"}`}>
            {players.length} / {range}
          </span>
        </div>
        <PlayerList players={players} characterNames={names} />
      </Card>

      {room.status === "lobby" ? (
        <>
          <Button onClick={start} disabled={!enough || starting}>
            {starting ? "Эхлүүлж байна…" : enough ? "Тоглоом эхлүүлэх" : `Дор хаяж ${room.minPlayers} тоглогч хэрэгтэй`}
          </Button>
          {error && <Notice>{error}</Notice>}
        </>
      ) : (
        <Notice>Тоглоом эхэллээ! Тоглогч бүр утсан дээрээ өөрийн дүрийг харж байна.</Notice>
      )}
    </div>
  );
}
