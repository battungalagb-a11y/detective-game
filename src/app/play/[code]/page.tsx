"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PlayerList } from "@/components/PlayerList";
import { Card, LinkButton, Notice } from "@/components/ui";
import { normalizeCode, safeStorage, storageKeys, type Room } from "@/lib/room";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { usePlayers } from "@/lib/usePlayers";

// Тоглогчийн утсан дээрх хүлээлгийн өрөө (лобби)
export default function PlayPage() {
  const params = useParams<{ code: string }>();
  const code = normalizeCode(params.code);
  const [room, setRoom] = useState<Room | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const players = usePlayers(room?.id ?? null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    setMeId(safeStorage()?.getItem(storageKeys.player(code)) ?? null);
    const supabase = getSupabase();
    let channel: ReturnType<typeof supabase.channel> | null = null;

    supabase
      .from("rooms")
      .select("*")
      .eq("code", code)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return setMissing(true);
        setRoom(data as Room);
        // Хост "Эхлүүлэх" дармагц энэ утсан дээр шууд мэдэгдэнэ
        channel = supabase
          .channel(`room-${data.id}`)
          .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "rooms", filter: `id=eq.${data.id}` },
            (payload) => setRoom(payload.new as Room),
          )
          .subscribe();
      });

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [code]);

  if (!isSupabaseConfigured()) return <Notice>Supabase холбогдоогүй байна.</Notice>;
  if (missing) return <Notice>Өрөө олдсонгүй.</Notice>;
  if (!room) return <p className="m-auto text-muted">Ачаалж байна…</p>;
  if (!meId) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-4">
        <Notice>Та энэ өрөөнд хараахан нэгдээгүй байна.</Notice>
        <LinkButton href={`/join/${code}`}>Нэгдэх</LinkButton>
      </div>
    );
  }

  const me = players.find((p) => p.id === meId);

  return (
    <div className="flex flex-col gap-5">
      <div className="text-center">
        <p className="text-muted">Өрөө {room.code}</p>
        <h1 className="mt-1 text-2xl font-bold">
          {me ? `Сайн уу, ${me.name}!` : "Сайн уу!"}
        </h1>
      </div>

      {room.status === "lobby" ? (
        <Card className="text-center">
          <div className="mx-auto mb-3 h-3 w-3 animate-pulse rounded-full bg-accent" />
          <p>Хост тоглоомыг эхлүүлэхийг хүлээж байна…</p>
        </Card>
      ) : (
        <Card className="border-accent text-center">
          <p className="text-lg font-semibold text-accent">Тоглоом эхэллээ!</p>
          <p className="mt-1 text-sm text-muted">Таны үүрэг энд гарч ирнэ.</p>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 font-semibold">Тоглогчид ({players.length})</h2>
        <PlayerList players={players} meId={meId} />
      </Card>
    </div>
  );
}
