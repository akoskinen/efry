"use client";

import { useEffect, useMemo, useState } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const type = url.searchParams.get("type");
      const tokenHash = url.searchParams.get("token_hash");
      const token = url.searchParams.get("token");
      const err = url.searchParams.get("error");
      const errDesc = url.searchParams.get("error_description");

      // Some flows (invite) may arrive as an implicit callback using the URL hash.
      const hashParams = new URLSearchParams(
        window.location.hash.startsWith("#")
          ? window.location.hash.slice(1)
          : window.location.hash,
      );
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");

      setDetails(
        [
          code ? "code=present" : "code=missing",
          type ? `type=${type}` : "type=missing",
          tokenHash ? "token_hash=present" : "token_hash=missing",
          token ? "token=present" : "token=missing",
          accessToken ? "access_token=present" : "access_token=missing",
          refreshToken ? "refresh_token=present" : "refresh_token=missing",
        ].join(" · "),
      );

      // If Supabase sent an error to the callback, show it.
      if (err) {
        setError(errDesc ? `${err}: ${errDesc}` : err);
        return;
      }

      // If the session is already established (e.g., if Supabase handled the callback
      // before we disabled detectSessionInUrl, or the user refreshed), just go through.
      const existing = await supabase.auth.getSession();
      if (existing.data.session) {
        window.location.replace("/dashboard");
        return;
      }

      // Prefer explicit handling over relying on background initialization timing.
      const result = code
        ? await supabase.auth.exchangeCodeForSession(code)
        : type && (tokenHash || token)
          ? await supabase.auth.verifyOtp({
              // Supabase links may provide either token_hash or token. The "token"
              // in verify links is already hashed.
              type: type as any,
              token_hash: (tokenHash ?? token) as string,
            })
          : accessToken && refreshToken
            ? await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken,
              })
            : null;

      if (!result) {
        setError(
          "No session parameters found in callback URL. Please request a fresh invite link and open it in the same browser.",
        );
        return;
      }

      const { data, error } = result;

      if (cancelled) return;

      if (error) {
        setError(error.message);
        return;
      }

      if (!data.session) {
        setError(
          "No session found in callback URL. Please request a fresh invite link and try again.",
        );
        return;
      }

      // Clean URL (remove code/hash) to prevent accidental re-processing on refresh.
      window.history.replaceState({}, document.title, "/auth/callback");
      window.location.replace("/dashboard");
    })();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200 p-6">
        <p className="text-sm font-semibold tracking-wide text-zinc-500">
          eFoil Racing ry
        </p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">
          Signing you in…
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Please wait. You’ll be redirected automatically.
        </p>

        {error ? (
          <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-900 ring-1 ring-rose-200">
            {error}
          </div>
        ) : null}

        {details ? (
          <p className="mt-3 text-xs text-zinc-500">{details}</p>
        ) : null}
      </div>
    </div>
  );
}


