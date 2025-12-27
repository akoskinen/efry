import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { mustGetEnv } from "@/lib/env";

/**
 * Server Components: cookies are read-only in Next.js (cannot set/remove).
 * Use this client in pages/layouts/components.
 */
export async function createSupabaseServerComponentClient() {
  const cookieStore = await cookies();

  return createServerClient(
    mustGetEnv("NEXT_PUBLIC_SUPABASE_URL"),
    mustGetEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll().map((c) => ({ name: c.name, value: c.value }));
        },
        setAll(cookiesToSet) {
          // Intentionally no-op: Next.js forbids mutating cookies in Server Components.
          // Cookie updates happen in Route Handlers or Server Actions.
          void cookiesToSet;
        },
      },
    },
  );
}

/**
 * Server Actions: cookies ARE mutable.
 * Use this client inside `use server` actions when you need auth mutations.
 */
export async function createSupabaseServerActionClient() {
  const cookieStore = await cookies();

  return createServerClient(
    mustGetEnv("NEXT_PUBLIC_SUPABASE_URL"),
    mustGetEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll().map((c) => ({ name: c.name, value: c.value }));
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set({ name, value, ...options });
          });
        },
      },
    },
  );
}


