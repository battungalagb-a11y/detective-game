"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Notice } from "@/components/ui";
import { api, storageKeys, writeStored } from "@/lib/room";
import { isSupabaseConfigured } from "@/lib/supabase/client";

type Summary = {
  id: string; title: string; minPlayers: number; maxPlayers: number; stageCount: number; mode?: "classic" | "nights";
};

export function CasePicker({ cases }: { cases: Summary[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState(cases.length === 1 ? cases[0].id : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isSupabaseConfigured()) return <Notice>Supabase холбогдоогүй байна. README.md-г үзнэ үү.</Notice>;
  if (cases.length === 0) return <Notice>cases/ хавтаст хэрэг алга байна.</Notice>;

  const open = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const { code, hostToken } = await api<{ code: string; hostToken: string }>("/api/rooms", {
        method: "POST",
        body: { caseId: selected },
      });
      writeStored(storageKeys.host(code), hostToken);
      router.push(`/host/${code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <ul className="space-y-3">
        {cases.map((c) => {
          const active = c.id === selected;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setSelected(c.id)}
                aria-pressed={active}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  active ? "border-accent bg-accent/10" : "border-border bg-surface"
                }`}
              >
                <span className="block text-lg font-semibold">{c.title}</span>
                <span className="mt-1 block text-sm text-muted">
                  {c.minPlayers === c.maxPlayers ? c.minPlayers : `${c.minPlayers}–${c.maxPlayers}`} тоглогч ·{" "}
                  {c.mode === "nights" ? `${c.stageCount} шөнө` : `${c.stageCount} шат`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <Button onClick={open} disabled={!selected || busy}>
        {busy ? "Өрөө нээж байна…" : "Өрөө нээх"}
      </Button>
      {error && <Notice>{error}</Notice>}
    </>
  );
}
