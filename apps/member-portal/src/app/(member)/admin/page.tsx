import { redirect } from "next/navigation";

import { MobileShell } from "@/components/MobileShell";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";
import { addAttendanceEvent } from "@/app/(member)/admin/actions";
import { InviteLinkForm } from "@/app/(member)/admin/InviteLinkForm";
import { formatSeasonRange, getSeasonForDate } from "@/lib/membership";

type MemberRow = {
  id: string;
  full_name: string | null;
  city: string | null;
  is_admin: boolean;
  license_to_fly_completed_at: string | null;
  created_at: string;
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const attendanceAdded = sp.attendance_added === "1";
  const error = typeof sp.error === "string" ? sp.error : undefined;

  const supabase = await createSupabaseServerComponentClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase
    .from("member_profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!me?.is_admin) redirect("/dashboard");

  const { data: members } = await supabase
    .from("member_profiles")
    .select("id,full_name,city,is_admin,license_to_fly_completed_at,created_at")
    .order("created_at", { ascending: false })
    .returns<MemberRow[]>();

  const season = getSeasonForDate(new Date());

  return (
    <MobileShell title="Admin">
      <div className="space-y-3">
        {attendanceAdded ? (
          <div className="rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
            Attendance added.
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-900 ring-1 ring-rose-200">
            {error}
          </div>
        ) : null}

        <InviteLinkForm />

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 space-y-3">
          <p className="text-sm font-semibold">Add attendance (session)</p>
          <p className="text-xs text-zinc-500">
            Visits count toward tier only within{" "}
            <span className="font-medium text-zinc-700">{season.label}</span>:{" "}
            {formatSeasonRange(season)}.
          </p>
          <form action={addAttendanceEvent} className="space-y-2">
            <label className="block text-sm text-zinc-700">
              Member
              <select
                name="member_id"
                required
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-400"
              >
                {(members ?? []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {(m.full_name ?? m.id.slice(0, 8)) +
                      (m.city ? ` — ${m.city}` : "")}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-zinc-700">
              Date
              <input
                name="event_date"
                type="date"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-400"
              />
            </label>
            <label className="block text-sm text-zinc-700">
              Notes (optional)
              <input
                name="notes"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-400"
                placeholder="e.g., track drills, open water, etc."
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              Add attendance
            </button>
          </form>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <p className="text-sm font-semibold">Members</p>
          <div className="mt-3 divide-y divide-zinc-100">
            {(members ?? []).slice(0, 25).map((m) => (
              <div key={m.id} className="py-3">
                <p className="text-sm font-medium text-zinc-900">
                  {m.full_name ?? "Unnamed member"}{" "}
                  {m.is_admin ? (
                    <span className="ml-2 rounded-full bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-white">
                      admin
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-xs text-zinc-600">
                  {m.city ? `${m.city} · ` : ""}
                  License To Fly:{" "}
                  {m.license_to_fly_completed_at ? "yes" : "no"} · Joined:{" "}
                  {new Date(m.created_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            Showing latest 25 members.
          </p>
        </div>
      </div>
    </MobileShell>
  );
}


