"use client";

import { useMemo, useState, useTransition } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function LoginForm() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        setSent(false);

        const trimmed = email.trim();
        if (!trimmed) {
          setError("Please enter a valid email address.");
          return;
        }

        startTransition(async () => {
          const { error } = await supabase.auth.signInWithOtp({
            email: trimmed,
            options: {
              emailRedirectTo: `${window.location.origin}/auth/callback`,
              // Invite-only portal: do not allow self-signup from the login page.
              shouldCreateUser: false,
            },
          });

          if (error) {
            // Common: "Signups not allowed for this instance" or "User not found"
            setError(error.message);
            return;
          }

          setSent(true);
        });
      }}
    >
      {sent ? (
        <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900 ring-1 ring-emerald-200">
          Magic link sent. Please check your email.
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-900 ring-1 ring-rose-200">
          {error}
        </div>
      ) : null}

      <label className="block text-sm font-medium text-zinc-800">
        Email
        <input
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 block w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base outline-none ring-0 focus:border-zinc-400"
          placeholder="you@example.com"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 active:bg-zinc-950 disabled:opacity-60"
      >
        {isPending ? "Sending…" : "Send magic link"}
      </button>
    </form>
  );
}


