import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Supabase-тай холбогдох "гүүр". Бүх хуудас үүнийг ашиглана.
let client: SupabaseClient | null = null;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase-ийн шинэ нэр (PUBLISHABLE_KEY) болон хуучин нэр (ANON_KEY) хоёуланг таньна
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase тохируулаагүй байна. .env.local файлаа шалгана уу.",
    );
  }
  if (!client) {
    client = createBrowserClient(SUPABASE_URL!, SUPABASE_KEY!);
  }
  return client;
}
