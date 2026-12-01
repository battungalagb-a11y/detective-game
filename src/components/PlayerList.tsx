import type { Player } from "@/lib/room";

export function PlayerList({
  players,
  meId,
  characterNames,
}: {
  players: Player[];
  meId?: string;
  characterNames?: Record<string, string>;
}) {
  if (players.length === 0) {
    return <p className="py-4 text-center text-muted">Тоглогч хүлээж байна…</p>;
  }
  return (
    <ul className="space-y-2">
      {players.map((p, i) => (
        <li key={p.id} className="flex items-center gap-3 rounded-xl bg-background px-4 py-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-highlight">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate">{p.name}</span>
            {p.character_id && characterNames?.[p.character_id] && (
              <span className="block truncate text-xs text-muted">
                {characterNames[p.character_id]}
              </span>
            )}
          </span>
          {p.died_round != null && <span className="text-xs text-muted" title="Алагдсан">👻 Сүнс</span>}
          {p.died_round == null && p.detained_round != null && (
            <span className="text-xs text-green-400" title="Түгжигдсэн ч шөнө өөр хүн алагдсан тул цагаатгагдсан">✓ Цагаатгагдсан</span>
          )}
          {p.id === meId && <span className="text-xs text-highlight">Та</span>}
        </li>
      ))}
    </ul>
  );
}
