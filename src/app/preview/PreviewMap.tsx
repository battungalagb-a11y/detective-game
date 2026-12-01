"use client";

// Дүр шалгах хуудасны зураг: "Би энд байсан" тэмдэглэгээг энэ хуудсан дотор туршина.
// Жинхэнэ тоглоомд энэ нь бүх утсанд Supabase-ээр зэрэг харагдана. Энд зөвхөн энэ хуудсанд.
import { useState } from "react";
import HouseMap, { type MapClue, type MapToken } from "@/components/HouseMap";
import type { CaseMap } from "@/lib/maps";

export default function PreviewMap({
  map,
  me,
  others,
  portraits,
  clues,
  currentStage,
}: {
  map: CaseMap;
  me: string; // сонгосон дүрийн нэр
  others: { name: string; roomId: string }[]; // бусад тоглогчдын жишээ тэмдэглэгээ
  portraits: Record<string, string>;
  clues: MapClue[];
  currentStage: number;
}) {
  const [mine, setMine] = useState<string | null>(null);
  const tokens: MapToken[] = [
    ...others.map((o, i) => ({ id: `o${i}`, name: `${o.name} (жишээ)`, short: o.name, portrait: portraits[o.name], roomId: o.roomId })),
    ...(mine ? [{ id: "me", name: me, short: me, portrait: portraits[me], roomId: mine, mine: true }] : []),
  ];
  return <HouseMap map={map} tokens={tokens} clues={clues} currentStage={currentStage} onPin={setMine} myRoomId={mine} />;
}
