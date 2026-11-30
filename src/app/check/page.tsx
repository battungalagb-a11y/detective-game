"use client";
import { useState } from "react";
import { Button, Card, Notice } from "@/components/ui";
import { api } from "@/lib/room";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

// Нууцын шалгалт: "сонирхогч тоглогч" хөтчөөсөө хийж чадах бүх зүйлийг туршина.
// Тест өрөө нээж, туршилтын тоглогчдыг нэгтгээд, тоглоомыг эхнээс нь дуустал явуулна.
type Row = { name: string; ok: boolean; detail: string };

type Me = {
  character?: { id: string };
  notes?: { stageIndex: number; text: string }[];
  publicView?: { stage: { index: number }; clues: { stageIndex: number; text: string }[] };
};

export default function CheckPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);

  const run = async () => {
    setRows([]);
    setFatal(null);
    setRunning(true);
    const out: Row[] = [];
    const check = (name: string, ok: boolean, detail = "") => {
      out.push({ name, ok, detail });
      setRows([...out]);
    };
    const blocked = (res: { error: unknown; data: unknown }) =>
      Boolean(res.error) || (Array.isArray(res.data) && res.data.length === 0) || res.data === null;

    let step = "Эхлэл";
    try {
      const sb = getSupabase();

      // --- Бэлтгэл: тест өрөө ---
      step = "Хэргийн жагсаалт авах";
      const cases = await api<{ id: string; minPlayers: number; stageCount: number }[]>("/api/cases");
      const c = [...cases].sort((a, b) => a.minPlayers - b.minPlayers)[0];
      if (!c) throw new Error("Хэрэг алга");
      step = "Тест өрөө нээх";
      const { code, hostToken } = await api<{ code: string; hostToken: string }>("/api/rooms", {
        method: "POST", body: { caseId: c.id },
      });
      const host = { "x-host-token": hostToken };
      const tokens: string[] = [];
      step = "Туршилтын тоглогч нэгдэх";
      for (let i = 1; i <= c.minPlayers; i++) {
        const { token } = await api<{ token: string }>(`/api/rooms/${code}/join`, {
          method: "POST", body: { name: `Шалгагч ${i}` },
        });
        tokens.push(token);
      }
      const me = (t: string) => api<Me & { room: { id: string } }>(`/api/rooms/${code}/me`, { headers: { "x-player-token": t } });
      step = "Тоглогчийг таних";
      const roomId = (await me(tokens[0])).room.id;
      step = "Тоглоом эхлүүлэх";
      await api(`/api/rooms/${code}/start`, { method: "POST", headers: host });

      step = "Халдлагын шалгалтууд";
      // --- 1. Өгөгдлийн сан руу шууд халдах ---
      check("Нууц түлхүүрүүдийг унших", blocked(await sb.from("player_secrets").select("*")), "player_secrets");
      check("Хостын түлхүүрийг унших", blocked(await sb.from("room_secrets").select("*")), "room_secrets");
      check("Саналуудыг унших", blocked(await sb.from("votes").select("*")), "votes");
      check("Өрөөг шууд үүсгэх", blocked(await sb.from("rooms").insert({ code: "QQQQ", case_id: c.id }).select()));
      check("Шатыг өөрөө ахиулах", blocked(await sb.from("rooms").update({ stage: 9 }).eq("id", roomId).select()));
      check("Өөрийн дүрийг солих", blocked(await sb.from("players").update({ character_id: "x" }).eq("room_id", roomId).select()));
      check("Тоглогч устгах", blocked(await sb.from("players").delete().eq("room_id", roomId).select()));
      check("Хуурамч санал оруулах", blocked(await sb.from("votes").insert({ player_id: crypto.randomUUID(), room_id: roomId, suspect_id: "x" }).select()));
      check("Хостын түлхүүргүйгээр шат ахиулах", blocked(await sb.rpc("advance_stage", { p_code: code, p_token: "taamag", p_stage_count: 9 })));
      check("Таамгаар тоглогчийн түлхүүр оруулах", blocked(await sb.rpc("get_player", { p_token: "0".repeat(64) })));
      check("Хэргийн агуулгын хүснэгт хайх", blocked(await sb.from("cases").select("*")), "өгөгдлийн санд хэрэг огт байхгүй");

      // --- 2. Сервер рүү халдах ---
      const fileRes = await fetch(`/cases/${c.id}.json`);
      check("Хэргийн JSON файлыг шууд татах", fileRes.status === 404, `HTTP ${fileRes.status}`);
      const noTok = await fetch(`/api/rooms/${code}/me`);
      check("Түлхүүргүйгээр дүрийн мэдээлэл асуух", noTok.status === 401, `HTTP ${noTok.status}`);
      const early = await fetch(`/api/rooms/${code}/results`);
      check("Тоглоом дуусахаас өмнө хариулт асуух", early.status === 403, `HTTP ${early.status}`);

      // --- 3. Тоглогч бүр зөвхөн өөрийнхийгөө авч байна уу ---
      const views = await Promise.all(tokens.map(me));
      const chars = views.map((v) => v.character?.id);
      check("Сервер дүрийг давхардуулалгүй хуваарилсан", new Set(chars).size === chars.length && chars.every(Boolean), chars.join(", "));
      let crossLeak = false;
      views.forEach((v, i) => {
        const body = JSON.stringify(v);
        views.forEach((o, j) => {
          if (i !== j) o.notes?.forEach((n) => n.text.length > 5 && body.includes(n.text) && (crossLeak = true));
        });
      });
      check("Бусдын хувийн мэдээлэл ирэхгүй", !crossLeak);
      const futureLeak = views.some(
        (v) => v.notes?.some((n) => n.stageIndex > 0) || v.publicView?.clues.some((cl) => cl.stageIndex > 0),
      );
      check("Ирээгүй шатны мэдээлэл ирэхгүй", !futureLeak, "1-р шатанд байхад");
      const answerLeak = views.some((v) => /culprit|solution|motive|explanation/i.test(JSON.stringify(v)));
      check("Хариулт утас руу ирэхгүй", !answerLeak);

      // --- 4. Хөтчийн кодонд нууц бий юу ---
      const scripts = [...document.querySelectorAll("script[src]")].map((s) => (s as HTMLScriptElement).src);
      const code_ = (await Promise.all(scripts.map((s) => fetch(s).then((r) => r.text())))).join("\n");
      const secretBits = views.flatMap((v) => v.notes?.map((n) => n.text.slice(0, 25)) ?? []).filter((t) => t.length > 8);
      // Хайх үгсийг кодлож бичсэн — эс бөгөөс энэ хуудас өөрөө "олдвор" болно
      const fieldNames = [atob("Y3VscHJpdElk"), atob("cHJpdmF0ZUluZm8=")];
      const inBundle = secretBits.some((t) => code_.includes(t)) || fieldNames.some((f) => code_.includes(f));
      check("Хөтчийн JS кодонд хэргийн нууц алга", !inBundle, `${scripts.length} файл шалгав`);

      step = "Санал хураалтын шалгалт";
      // --- 5. Санал хураалтын нууц ---
      for (let s = 0; s < c.stageCount; s++) await api(`/api/rooms/${code}/advance`, { method: "POST", headers: host });
      const later = await me(tokens[0]);
      check("Шат ахихад шинэ мэдээлэл нээгдэнэ", (later.publicView?.stage.index ?? 0) === c.stageCount - 1);
      const suspects = (later as { vote?: { suspects: { id: string }[] } }).vote?.suspects ?? [];
      for (const t of tokens.slice(0, -1)) {
        await api(`/api/rooms/${code}/vote`, { method: "POST", body: { suspectId: suspects[0].id }, headers: { "x-player-token": t } });
      }
      check("Санал хураалтын үеэр саналуудыг унших", blocked(await sb.from("votes").select("*")));
      const mid = await fetch(`/api/rooms/${code}/results`);
      check("Бүгд санал өгөхөөс өмнө дүн харах", mid.status === 403, `HTTP ${mid.status}`);
      await api(`/api/rooms/${code}/vote`, { method: "POST", body: { suspectId: suspects[0].id }, headers: { "x-player-token": tokens.at(-1)! } });
      const final = await fetch(`/api/rooms/${code}/results`);
      check("Бүгд санал өгмөгц тайлал нээгдэнэ", final.status === 200, `HTTP ${final.status}`);
    } catch (e) {
      setFatal(`[${step}] ${(e as Error).message}`);
    }
    setRunning(false);
  };

  const failed = rows.filter((r) => !r.ok).length;

  return (
    <div className="flex flex-col gap-5">
      <header className="pt-4 text-center">
        <h1 className="text-2xl font-bold">🛡 Нууцын шалгалт</h1>
        <p className="mt-1 text-sm text-muted">
          Сонирхогч тоглогч хөтчөөсөө хийж чадах бүх оролдлогыг туршина. Тест өрөө нээгдэж, туршилтын тоглогчид
          нэгдэнэ (1 хоногийн дараа автоматаар устна).
        </p>
      </header>
      {!isSupabaseConfigured() && <Notice>Supabase холбогдоогүй байна.</Notice>}
      {SUPABASE_URL && (
        <p className="break-all text-center text-xs text-muted">
          Supabase хаяг: <code className="text-foreground">{JSON.stringify(SUPABASE_URL)}</code>
        </p>
      )}
      {SUPABASE_KEY && (
        <p className="break-all text-center text-xs text-muted">
          Түлхүүр: <code className="text-foreground">{SUPABASE_KEY.slice(0, 18)}…</code> ({SUPABASE_KEY.length} тэмдэгт)
          {/\.\.\.|…|\s|"|'/.test(SUPABASE_KEY) && (
            <span className="block text-red-300">⚠ Түлхүүр дотор «...», хоосон зай эсвэл хашилт байна — бүтэн хуулаагүй байна</span>
          )}
        </p>
      )}
      <Button onClick={run} disabled={running || !isSupabaseConfigured()}>
        {running ? "Шалгаж байна…" : "Шалгалт эхлүүлэх"}
      </Button>
      {fatal && <Notice>Шалгалт дуусаагүй: {fatal}</Notice>}
      {rows.length > 0 && !running && !fatal && (
        <Card className={`text-center font-semibold ${failed ? "text-red-300" : "text-green-400"}`}>
          {failed ? `❌ ${failed} асуудал олдлоо` : `✅ ${rows.length} шалгалт бүгд амжилттай — нууц хамгаалагдсан`}
        </Card>
      )}
      <ul className="space-y-2">
        {rows.map((r, i) => (
          <li key={i} className="flex gap-3 rounded-xl bg-surface p-3">
            <span>{r.ok ? "✅" : "❌"}</span>
            <span className="min-w-0 flex-1">
              <span className="block">{r.name}</span>
              {r.detail && <span className="block text-xs text-muted">{r.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
