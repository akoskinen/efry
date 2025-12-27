import Link from "next/link";

import { MobileShell } from "@/components/MobileShell";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";
import { updateProfile } from "@/app/(member)/profile/actions";

type MemberProfile = {
  full_name: string | null;
  bio: string | null;
  city: string | null;
  public_slug: string | null;
  opt_in_public: boolean;
  public_approved: boolean;
  is_admin: boolean;
  weekly_email_opt_in: boolean;
  activity_preference: "mixed" | "racetrack" | "flatwater" | "waves";
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const saved = sp.saved === "1";
  const error = typeof sp.error === "string" ? sp.error : undefined;

  const supabase = await createSupabaseServerComponentClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("member_profiles")
    .select(
      "full_name,bio,city,public_slug,opt_in_public,public_approved,is_admin,weekly_email_opt_in,activity_preference",
    )
    .eq("id", user?.id ?? "")
    .maybeSingle()
    .returns<MemberProfile>();

  const publicUrl =
    profile?.opt_in_public && profile?.public_approved && profile?.public_slug
      ? `/profiles/${profile.public_slug}`
      : null;

  return (
    <MobileShell title="Profile">
      <div className="space-y-3">
        {saved ? (
          <div className="rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
            Saved.
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-900 ring-1 ring-rose-200">
            {error === "invalid" ? "Please check your inputs." : error}
          </div>
        ) : null}

        <form
          action={updateProfile}
          className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 space-y-3"
        >
          <label className="block text-sm font-medium text-zinc-800">
            Name (optional)
            <input
              name="full_name"
              defaultValue={profile?.full_name ?? ""}
              className="mt-1 block w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base outline-none focus:border-zinc-400"
              placeholder="Your name"
            />
          </label>

          <label className="block text-sm font-medium text-zinc-800">
            City (optional)
            <input
              name="city"
              defaultValue={profile?.city ?? ""}
              className="mt-1 block w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base outline-none focus:border-zinc-400"
              placeholder="Helsinki"
            />
          </label>

          <label className="block text-sm font-medium text-zinc-800">
            Bio (optional)
            <textarea
              name="bio"
              defaultValue={profile?.bio ?? ""}
              className="mt-1 block w-full min-h-28 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base outline-none focus:border-zinc-400"
              placeholder="A few lines about you and your riding goals…"
            />
          </label>

          <label className="flex items-center gap-2 text-sm text-zinc-800">
            <input
              type="checkbox"
              name="opt_in_public"
              defaultChecked={profile?.opt_in_public ?? false}
              className="h-4 w-4 rounded border-zinc-300"
            />
            Make my profile public (voluntary)
          </label>

          <div className="rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200 space-y-2">
            <p className="text-sm font-semibold">Weekly email suggestions</p>
            <label className="flex items-center gap-2 text-sm text-zinc-800">
              <input
                type="checkbox"
                name="weekly_email_opt_in"
                defaultChecked={profile?.weekly_email_opt_in ?? false}
                className="h-4 w-4 rounded border-zinc-300"
              />
              Email me personalized “best session windows” on Mondays
            </label>

            <label className="block text-sm font-medium text-zinc-800">
              Preference
              <select
                name="activity_preference"
                defaultValue={profile?.activity_preference ?? "mixed"}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-400"
              >
                <option value="mixed">Mixed</option>
                <option value="racetrack">Racetrack practice</option>
                <option value="flatwater">Flatwater fundamentals</option>
                <option value="waves">Open water / waves</option>
              </select>
            </label>

            <p className="text-xs text-zinc-500">
              You can always reply to the email to reserve; availability is confirmed manually.
            </p>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 active:bg-zinc-950"
          >
            Save profile
          </button>
        </form>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <p className="text-sm font-semibold">Public profile</p>
          <p className="mt-1 text-sm text-zinc-600">
            {publicUrl
              ? "Your public profile is visible."
              : profile?.opt_in_public
                ? "Enabled — waiting for approval."
                : "Disabled."}
          </p>
          {publicUrl ? (
            <p className="mt-2 text-sm">
              <Link className="underline" href={publicUrl}>
                View public profile
              </Link>
            </p>
          ) : null}
        </div>

        {profile?.is_admin ? (
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
            <p className="text-sm font-semibold">Admin</p>
            <p className="mt-2 text-sm">
              <Link className="underline" href="/admin">
                Open admin console
              </Link>
            </p>
          </div>
        ) : null}
      </div>
    </MobileShell>
  );
}


