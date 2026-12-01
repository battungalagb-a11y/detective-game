import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, SUPABASE_KEY, SUPABASE_URL } from "./env";

// Сервер талын Supabase холболт (API маршрутууд ашиглана)
let client: SupabaseClient | null = null;

export function getServerSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) throw new ApiError("Supabase тохируулаагүй байна", 500);
  return (client ??= createClient(SUPABASE_URL!, SUPABASE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }));
}

export class ApiError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

// Өгөгдлийн сангийн функц дуудаад алдааг ойлгомжтой мессеж болгоно
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await getServerSupabase().rpc(fn, args);
  if (error) {
    console.error(`[rpc ${fn}]`, error);
    // P0001 = бидний өөрсдийн бичсэн (монгол) алдааны мессеж
    if (error.code === "P0001") throw new ApiError(error.message, 400);
    if (error.code === "PGRST202")
      throw new ApiError("Өгөгдлийн сан шинэчлэгдээгүй байна. supabase/ хавтсын хамгийн сүүлийн SQL файлыг ажиллуулна уу.", 500);
    // Оношлоход туслах: өгөгдлийн сангийн алдааны код ба товч тайлбар
    const why = `${error.code ?? ""} ${error.message ?? ""} ${error.details ?? ""}`.trim().slice(0, 220);
    throw new ApiError(`Өгөгдлийн сангийн алдаа (${fn}) — ${why}`, 500);
  }
  return data as T;
}
