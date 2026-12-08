import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseEnv } from "@/lib/env";

/** Client acting as the signed-in user (anon key + session cookie). RLS applies. */
export async function createUserClient(): Promise<SupabaseClient> {
  const { url, anonKey } = supabaseEnv();
  const store = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are refreshed by proxy.ts instead.
        }
      },
    },
  });
}

let service: SupabaseClient | null = null;

/** Service-role client. Bypasses RLS — only ever used after server-side authorisation. */
export function createServiceClient(): SupabaseClient {
  if (service) return service;
  const { url, serviceRoleKey } = supabaseEnv();
  service = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return service;
}
