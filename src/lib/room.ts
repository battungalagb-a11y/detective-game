// Өрөө, тоглогчийн мэдээллийн бүтэц болон туслах функцууд

export type RoomStatus = "lobby" | "playing" | "finished";

export type Room = {
  id: string;
  code: string;
  status: RoomStatus;
  created_at: string;
};

export type Player = {
  id: string;
  room_id: string;
  name: string;
  joined_at: string;
};

// Андуурагдахааргүй үсгүүд (0/O, 1/I хасагдсан)
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(length = 4) {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
}

export function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// Утас тус бүр "би хэн бэ" гэдгээ санахад хэрэглэнэ
export const storageKeys = {
  hostRoom: "detective.hostRoomId",
  player: (code: string) => `detective.player.${code}`,
};

export function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
