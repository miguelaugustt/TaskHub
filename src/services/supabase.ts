/**
 * Cliente Supabase (opcional).
 *
 * O TaskHub funciona em modo local (offline) quando as variáveis de ambiente
 * não estão definidas. Ao configurar VITE_SUPABASE_URL e
 * VITE_SUPABASE_ANON_KEY, autenticação e dados passam a usar o Supabase.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = Boolean(
  rawUrl && anonKey && isHttpsUrl(rawUrl),
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    })
  : null;

if (!isSupabaseConfigured && (rawUrl || anonKey)) {
  console.warn(
    "Supabase não configurado corretamente. Defina VITE_SUPABASE_URL (https) e VITE_SUPABASE_ANON_KEY.",
  );
}
