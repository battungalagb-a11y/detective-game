"use client";
import { useEffect, useState } from "react";

// Хэлэлцүүлгийн цаг хэмжигч. offset = серверийн цаг − энэ төхөөрөмжийн цаг
// (утасны цаг буруу байсан ч бүх дэлгэц ижил үлдэгдэл харуулна)
export function Timer({ endsAt, offset, size = "lg" }: { endsAt: string | null; offset: number; size?: "lg" | "sm" }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [endsAt]);

  if (!endsAt) return null;
  const left = Math.max(0, Math.ceil((new Date(endsAt).getTime() - (now + offset)) / 1000));
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const done = left === 0;

  if (size === "sm") {
    return (
      <span className={`rounded-full px-3 py-1 font-mono text-sm tabular-nums ${done ? "bg-red-500/20 text-red-300" : "bg-accent/15 text-highlight"}`}>
        ⏱ {done ? "Цаг дууслаа" : `${mm}:${ss}`}
      </span>
    );
  }
  return (
    <div className="text-center" role="timer" aria-live="off">
      <p className={`font-mono text-6xl font-bold tabular-nums ${done ? "animate-pulse text-red-400" : "text-foreground"}`}>
        {mm}:{ss}
      </p>
      {done && <p className="mt-1 text-sm text-red-300">Хэлэлцүүлгийн цаг дууслаа</p>}
    </div>
  );
}
