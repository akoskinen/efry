import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  // IMPORTANT: In Next.js, NEXT_PUBLIC_* env vars must be referenced statically
  // so the bundler can inline them into the client bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) {
    throw new Error("Missing required env var: NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!anonKey) {
    throw new Error("Missing required env var: NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  return createBrowserClient(url, anonKey, {
    auth: {
      // We handle auth redirects explicitly in `/auth/callback`.
      // Leaving this enabled can cause the URL params/hash to be cleared before
      // our callback page can read them (making debugging impossible).
      detectSessionInUrl: false,
    },
  });
}


