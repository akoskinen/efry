"use client";

import { useActionState } from "react";

import { generateInviteLink } from "@/app/(member)/admin/actions";

type State =
  | { ok: false; error?: string; email?: string; inviteLink?: string }
  | { ok: true; error?: string; email: string; inviteLink: string };

const initialState: State = { ok: false };

export function InviteLinkForm() {
  const [state, action, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const res = await generateInviteLink(formData);
      return res.ok
        ? { ok: true, email: res.email, inviteLink: res.inviteLink }
        : { ok: false, error: res.error };
    },
    initialState,
  );

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 space-y-3">
      <p className="text-sm font-semibold">Invite member (generate link)</p>
      <form action={action} className="flex gap-2">
        <input
          name="email"
          type="email"
          required
          placeholder="member@email.com"
          className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-400"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {pending ? "Generating…" : "Generate"}
        </button>
      </form>

      {state.error ? (
        <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-900 ring-1 ring-rose-200">
          {state.error}
        </div>
      ) : null}

      {state.ok ? (
        <div className="space-y-2">
          <p className="text-xs text-zinc-500">
            Send this link to <span className="font-medium">{state.email}</span>
            :
          </p>
          <div className="rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200">
            <p className="break-all text-xs text-zinc-800">{state.inviteLink}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
              onClick={async () => {
                await navigator.clipboard.writeText(state.inviteLink);
              }}
            >
              Copy link
            </button>
            <a
              className="flex-1 rounded-xl bg-zinc-900 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-zinc-800"
              href={`mailto:${encodeURIComponent(
                state.email,
              )}?subject=${encodeURIComponent(
                "eFoil Racing ry — Member portal invite",
              )}&body=${encodeURIComponent(
                `Welcome!\n\nUse this link to activate your member portal access:\n\n${state.inviteLink}\n`,
              )}`}
            >
              Email link
            </a>
          </div>
          <p className="text-xs text-zinc-500">
            This avoids PKCE “code verifier” issues with admin-created invites.
          </p>
        </div>
      ) : null}
    </div>
  );
}


