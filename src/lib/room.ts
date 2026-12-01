// Өрөө, тоглогчийн мэдээллийн бүтэц болон туслах функцууд
// (хөтөч болон сервер хоёулаа ашиглана — нууц зүйл энд байхгүй)

export type RoomStatus = "lobby" | "playing" | "voting" | "finished";

export type Player = {
  id: string;
  room_id: string;
  name: string;
  character_id: string | null;
  has_voted: boolean;
  joined_at: string;
  // Шөнийн горим (supabase/005-аас хойш)
  died_round?: number | null;
  detained_round?: number | null;
  // Хэргийн газрын зураг дээр тэмдэглэсэн өрөө (supabase/006-аас хойш)
  map_room?: string | null;
};

// Тоглогчдын тэмдэглэгээг зургийн "token" болгоно. Дүрийн нэрээр харуулна (тоглогчийн нэр хаалтанд).
// meId өгвөл тухайн тоглогчийн өөрийн тэмдэглэгээг "mine" гэж тэмдэглэнэ (өөр өнгөөр харагдана).
// portraits: дүрийн нэр → хөрөг зураг (catalog.ts portraitsFor). Зурагтай дүр зургаараа харагдана.
export function mapTokens(
  players: Player[],
  characterNames: Record<string, string>,
  meId?: string,
  portraits: Record<string, string> = {},
) {
  return players
    .filter((p) => p.map_room)
    .map((p) => {
      const ch = p.character_id ? characterNames[p.character_id] : null;
      return {
        id: p.id,
        name: ch ? `${ch} (${p.name})` : p.name,
        short: ch ?? p.name,
        portrait: ch ? portraits[ch] ?? null : null,
        roomId: p.map_room!,
        mine: p.id === meId,
      };
    });
}

// Шөнийн горимд санал өгөх эрхтэй (сүнс биш) тоглогчид
export const votersOf = (players: Player[]) => players.filter((p) => p.died_round == null);

export const CODE_LENGTH = 4;

// Өрөөний код зөвхөн 4 латин том үсэг
export function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, CODE_LENGTH);
}

// Утас бүр "би хэн бэ" гэдгээ санах нууц түлхүүрүүд (утас унтраад ассан ч хадгалагдана)
export const storageKeys = {
  host: (code: string) => `detective.host.${code}`,
  player: (code: string) => `detective.player.${code}`,
};

export function readStored(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* хувийн горимд хадгалах боломжгүй байж болно */
  }
}

// Серверийн API дуудах жижиг туслах: алдааг монгол мессежээр буцаана
export async function api<T>(
  url: string,
  init: { method?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers: { "content-type": "application/json", ...init.headers },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiFailure(data.error ?? "Алдаа гарлаа.", res.status);
  return data as T;
}

export class ApiFailure extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}
