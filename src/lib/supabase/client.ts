import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, SUPABASE_KEY, SUPABASE_URL } from "./env";

export { isSupabaseConfigured };

// Хөтөч талын Supabase холболт. Зөвхөн УНШИХ, шууд шинэчлэлт (realtime) сонсоход ашиглана.
// Бичих бүх үйлдэл /api/... серверээр дамжина.
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase тохируулаагүй байна. .env.local файлаа шалгана уу.");
  }
  return (client ??= createBrowserClient(SUPABASE_URL!, SUPABASE_KEY!));
}
