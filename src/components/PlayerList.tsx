import type { Player } from "@/lib/room";

export function PlayerList({ players, meId }: { players: Player[]; meId?: string }) {
  if (players.length === 0) {
    return <p className="py-4 text-center text-muted">Тоглогч хүлээж байна…</p>;
  }
  return (
    <ul className="space-y-2">
      {players.map((p, i) => (
        <li
          key={p.id}
          className="flex items-center gap-3 rounded-xl bg-background px-4 py-3"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
            {i + 1}
          </span>
          <span className="flex-1 truncate">{p.name}</span>
          {p.id === meId && <span className="text-xs text-accent">Та</span>}
        </li>
      ))}
    </ul>
  );
}
