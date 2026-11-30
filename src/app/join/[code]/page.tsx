"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, Notice } from "@/components/ui";
import { normalizeCode, safeStorage, storageKeys } from "@/lib/room";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";

// QR уншуулсны дараа орох хуудас: нэрээ оруулаад өрөөнд нэгдэнэ
export default function JoinPage() {
  const params = useParams<{ code: string }>();
  const code = normalizeCode(params.code);
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Аль хэдийн нэгдсэн бол шууд лобби руу
  useEffect(() => {
    if (safeStorage()?.getItem(storageKeys.player(code))) {
      router.replace(`/play/${code}`);
    }
  }, [code, router]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const supabase = getSupabase();
      const { data: room } = await supabase
        .from("rooms")
        .select("id, status")
        .eq("code", code)
        .maybeSingle();
      if (!room) throw new Error("Ийм кодтой өрөө олдсонгүй.");
      if (room.status !== "lobby") throw new Error("Тоглоом аль хэдийн эхэлсэн байна.");

      const { data: player, error } = await supabase
        .from("players")
        .insert({ room_id: room.id, name: name.trim() })
        .select()
        .single();
      if (error) throw error;

      safeStorage()?.setItem(storageKeys.player(code), player.id);
      router.push(`/play/${code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа.");
      setBusy(false);
    }
  };

  if (!isSupabaseConfigured()) {
    return <Notice>Supabase холбогдоогүй байна. README.md-г үзнэ үү.</Notice>;
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-5">
      <div className="text-center">
        <p className="text-muted">Өрөө</p>
        <p className="text-4xl font-bold tracking-[0.3em] text-accent">{code}</p>
      </div>
      <Card>
        <form onSubmit={join} className="space-y-3">
          <label htmlFor="name" className="block text-sm text-muted">
            Таны нэр
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            autoFocus
            placeholder="Жишээ нь: Болд"
            className="h-14 w-full rounded-2xl border border-border bg-background px-4 text-lg outline-none focus:border-accent"
          />
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? "Нэгдэж байна…" : "Нэгдэх"}
          </Button>
        </form>
      </Card>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}
