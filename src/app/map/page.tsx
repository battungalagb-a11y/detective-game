"use client";

// Хэргийн газрын зургийг шалгах хуудас: /map
// Бүх хэргийн зураг (lib/maps.ts) нийтийн мэдээлэл тул энд харуулахад аюулгүй.
// Энд хийсэн тэмдэглэгээ зөвхөн энэ хуудсанд (туршилт). Жинхэнэ тоглоомд бүх утсанд харагдана.
import { useState } from "react";
import HouseMap, { type MapToken } from "@/components/HouseMap";
import { BrandBar, Card, Eyebrow } from "@/components/ui";
import { MAPS } from "@/lib/maps";

const DEMO: Record<string, MapToken[]> = {
  "ulaan-vagon": [
    { id: "d1", name: "Солонго (Тэст)", short: "Со", roomId: "kupe3" },
    { id: "d2", name: "Ирина (Тэст)", short: "Ир", roomId: "corridor" },
  ],
  zaisan: [{ id: "d1", name: "Ариун (Тэст)", short: "Ар", roomId: "dining" }],
};

export default function MapPreview() {
  const ids = Object.keys(MAPS);
  const [id, setId] = useState(ids[0]);
  const [mine, setMine] = useState<string | null>(null);
  const map = MAPS[id];
  const tokens: MapToken[] = [
    ...(DEMO[id] ?? []),
    ...(mine ? [{ id: "me", name: "Би", short: "Би", roomId: mine }] : []),
  ];
  return (
    <div className="flex flex-col gap-5">
      <BrandBar eyebrow="ЗУРАГ ШАЛГАХ" />
      <div>
        <Eyebrow>Хэргийн газар</Eyebrow>
        <h1 className="mt-2 text-3xl font-black leading-tight">{map.title}</h1>
      </div>
      <div className="flex gap-2">
        {ids.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setId(k);
              setMine(null);
            }}
            aria-pressed={k === id}
            className={`h-11 flex-1 border text-[12px] font-extrabold uppercase tracking-[0.14em] ${k === id ? "border-accent text-foreground" : "border-border text-muted"}`}
          >
            {k}
          </button>
        ))}
      </div>
      <Card>
        <HouseMap key={id} map={map} tokens={tokens} onPin={setMine} myRoomId={mine} />
      </Card>
    </div>
  );
}
