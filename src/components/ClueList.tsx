import type { ReactNode } from "react";

export type Clue = {
  id: string;
  kind: "clue" | "statement";
  title: string;
  text: string;
  stageIndex: number;
  stageTitle: string;
};

// Нийтийн сэжүүрүүд шатаар бүлэглэгдэнэ, хамгийн шинэ шат дээрээ.
// Тоглогчгүй дүрийн мэдүүлэг 🗣 тэмдэгтэйгээр сэжүүрийн дунд гарна.
export function ClueList({ clues, currentStage }: { clues: Clue[]; currentStage: number }) {
  if (clues.length === 0) return <p className="text-muted">Одоогоор сэжүүр алга.</p>;
  const stages = [...new Set(clues.map((c) => c.stageIndex))].sort((a, b) => b - a);
  return (
    <div className="space-y-5">
      {stages.map((si) => {
        const items = clues.filter((c) => c.stageIndex === si);
        return (
          <section key={si}>
            <h3 className="mb-2 flex items-center gap-2 text-sm text-muted">
              {items[0].stageTitle}
              {si === currentStage && <Badge>Шинэ</Badge>}
            </h3>
            <ul className="space-y-2">
              {items.map((c) => (
                <li key={c.id} className="rounded-xl bg-background p-3">
                  <p className="font-semibold">
                    {c.kind === "statement" ? "🗣 " : "🔎 "}
                    {c.title}
                  </p>
                  <p className={`mt-1 leading-relaxed ${c.kind === "statement" ? "italic" : ""}`}>
                    {c.kind === "statement" ? `“${c.text}”` : c.text}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-black">{children}</span>;
}
