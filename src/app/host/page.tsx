"use client";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { PlayerList } from "@/components/PlayerList";
import { Button, Card, Notice } from "@/components/ui";
import { generateRoomCode, safeStorage, storageKeys, type Room } from "@/lib/room";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { usePlayers } from "@/lib/usePlayers";

// Хостын хуудас: өрөө үүсгэж, QR код болон орж ирсэн тоглогчдыг харуулна
export default function HostPage() {
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const started = useRef(false);
  const players = usePlayers(room?.id ?? null);

  useEffect(() => {
    setOrigin(window.location.origin);
    if (started.current || !isSupabaseConfigured()) return;
    started.current = true;
    createRoom().then(setRoom).catch((e) => setError(e.message));
  }, []);

  const startGame = async () => {
    if (!room) return;
    const { error } = await getSupabase()
      .from("rooms")
      .update({ status: "playing" })
      .eq("id", room.id);
    if (error) setError(error.message);
    else setRoom({ ...room, status: "playing" });
  };

  if (!isSupabaseConfigured()) {
    return <Notice>Supabase холбогдоогүй байна. README.md-г үзнэ үү.</Notice>;
  }
  if (error) return <Notice>Алдаа гарлаа: {error}</Notice>;
  if (!room) return <p className="m-auto text-muted">Өрөө нээж байна…</p>;

  const joinUrl = `${origin}/join/${room.code}`;

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted">Утсаараа уншуулж нэгдээрэй</p>
        <div className="rounded-2xl bg-white p-4">
          <QRCodeSVG value={joinUrl} size={220} />
        </div>
        <div>
          <p className="text-sm text-muted">Өрөөний код</p>
          <p className="text-4xl font-bold tracking-[0.3em] text-accent">{room.code}</p>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Тоглогчид ({players.length})</h2>
        <PlayerList players={players} />
      </Card>

      {room.status === "lobby" ? (
        <Button onClick={startGame} disabled={players.length < 1}>
          Тоглоом эхлүүлэх
        </Button>
      ) : (
        <Notice>Тоглоом эхэллээ! (Тоглоомын дүрэм дараагийн алхамд нэмэгдэнэ.)</Notice>
      )}
    </div>
  );
}

// Давхардаагүй код олтол хэдэн удаа оролдоно
async function createRoom(): Promise<Room> {
  const supabase = getSupabase();
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase
      .from("rooms")
      .insert({ code: generateRoomCode() })
      .select()
      .single();
    if (!error && data) {
      safeStorage()?.setItem(storageKeys.hostRoom, data.id);
      return data as Room;
    }
    if (error && error.code !== "23505") throw error; // 23505 = код давхардсан
  }
  throw new Error("Өрөө үүсгэж чадсангүй. Дахин оролдоно уу.");
}
