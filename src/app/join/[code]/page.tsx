"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandBar, Button, Card, Eyebrow, Notice } from "@/components/ui";
import { api, normalizeCode, readStored, storageKeys, writeStored } from "@/lib/room";
import { isSupabaseConfigured } from "@/lib/supabase/client";

// QR уншуулсны дараа орох хуудас: нэрээ оруулаад өрөөнд нэгдэнэ
export default function JoinPage() {
  const code = normalizeCode(useParams<{ code: string }>().code);
  const router = useRouter();
  const [name, setName] = useState("");
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Энэ утас өмнө нь нэгдсэн бол шууд өөрийн дүр рүүгээ буцна
  useEffect(() => {
    const token = readStored(storageKeys.player(code));
    if (!token) return setChecking(false);
    api(`/api/rooms/${code}/me`, { headers: { "x-player-token": token } })
      .then(() => router.replace(`/play/${code}`))
      .catch(() => {
        writeStored(storageKeys.player(code), null);
        setChecking(false);
      });
  }, [code, router]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token } = await api<{ token: string }>(`/api/rooms/${code}/join`, {
        method: "POST",
        body: { name: name.trim() },
      });
      writeStored(storageKeys.player(code), token);
      router.replace(`/play/${code}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  if (!isSupabaseConfigured()) return <Notice>Supabase холбогдоогүй байна. README.md-г үзнэ үү.</Notice>;
  if (checking) return <p className="m-auto text-muted">Шалгаж байна…</p>;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <BrandBar />
      <div className="mt-auto text-center">
        <Eyebrow>Өрөөнд нэгдэх</Eyebrow>
        <p className="mt-2 font-serif text-5xl font-black tracking-[0.3em] text-gold">{code}</p>
      </div>
      <Card>
        <form onSubmit={join} className="space-y-3">
          <label htmlFor="name" className="block text-sm text-muted">Таны нэр</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            autoFocus
            autoComplete="nickname"
            enterKeyHint="go"
            placeholder="Жишээ нь: Болд"
            className="h-14 w-full rounded-2xl border border-border bg-background px-4 text-lg outline-none focus:border-accent"
          />
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? "Нэгдэж байна…" : "Нэгдэх"}
          </Button>
        </form>
      </Card>
      {error && <Notice>{error}</Notice>}
      <div className="mb-auto" />
    </div>
  );
}
