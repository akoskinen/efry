import { MobileShell } from "@/components/MobileShell";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";
import { getSeasonForDate, getTierFromVisits } from "@/lib/membership";
import { logout } from "@/app/(member)/logout/actions";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerComponentClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // MemberLayout enforces auth, but keep this safe.
  const email = user?.email ?? "member";

  const season = getSeasonForDate(new Date());

  // NOTE: DB schema comes next. For now, show placeholders if queries fail.
  let visits = 0;
  const { data: profile } = await supabase
    .from("member_profiles")
    .select("full_name, license_to_fly_completed_at")
    .eq("id", user?.id ?? "")
    .maybeSingle();

  const { count } = await supabase
    .from("attendance_events")
    .select("id", { count: "exact", head: true })
    .eq("event_type", "session")
    .eq("member_id", user?.id ?? "")
    .gte("event_date", season.start.toISOString().slice(0, 10))
    .lte("event_date", season.end.toISOString().slice(0, 10));

  visits = count ?? 0;

  const tier = getTierFromVisits(visits);

  return (
    <MobileShell title="Dashboard">
      <div className="space-y-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <p className="text-sm text-zinc-600">Signed in as</p>
          <p className="mt-1 text-base font-semibold">{email}</p>
          <p className="mt-2 text-sm text-zinc-600">
            Season:{" "}
            <span className="font-medium text-zinc-800">
              {season.label}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
            <p className="text-sm text-zinc-600">Visits this season</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {visits}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
            <p className="text-sm text-zinc-600">Current tier</p>
            <p className="mt-1 text-lg font-semibold tracking-tight">
              {tier.label}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{tier.subtitle}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <p className="text-sm font-semibold">License To Fly</p>
          <p className="mt-1 text-sm text-zinc-600">
            {profile?.license_to_fly_completed_at
              ? "Completed — welcome to the association."
              : "Required before membership. (Admin marks this complete.)"}
          </p>
        </div>

        <form action={logout}>
          <button
            type="submit"
            className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 active:bg-zinc-950"
          >
            Sign out
          </button>
        </form>
      </div>
    </MobileShell>
  );
}


