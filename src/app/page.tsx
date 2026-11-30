"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, LinkButton, Notice } from "@/components/ui";
import { normalizeCode } from "@/lib/room";
import { isSupabaseConfigured } from "@/lib/supabase/client";

// Нүүр хуудас: өрөө нээх эсвэл кодоор нэгдэх
export default function Home() {
  const router = useRouter();
  const [code, setCode] = useState("");

  return (
    <div className="flex flex-1 flex-col gap-6">
      <header className="pt-8 text-center">
        <div className="text-5xl">🕵️</div>
        <h1 className="mt-3 text-3xl font-bold">Мөрдөгч</h1>
        <p className="mt-2 text-muted">Найзуудтайгаа нууцыг тайлцгаая</p>
      </header>

      {!isSupabaseConfigured() && (
        <Notice>
          Supabase холбогдоогүй байна. README.md доторх 2-р алхмыг дагана уу.
        </Notice>
      )}

      <LinkButton href="/host">Өрөө нээх</LinkButton>

      <Card>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const c = normalizeCode(code);
            if (c.length === 4) router.push(`/join/${c}`);
          }}
        >
          <label htmlFor="code" className="block text-sm text-muted">
            Өрөөний кодоор нэгдэх
          </label>
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            placeholder="ABCD"
            maxLength={4}
            autoCapitalize="characters"
            autoComplete="off"
            className="h-14 w-full rounded-2xl border border-border bg-background text-center text-2xl font-bold tracking-[0.4em] outline-none focus:border-accent"
          />
          <Button type="submit" variant="secondary" disabled={code.length !== 4}>
            Нэгдэх
          </Button>
        </form>
      </Card>
    </div>
  );
}
