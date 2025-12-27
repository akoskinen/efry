import { MobileShell } from "@/components/MobileShell";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";
import { getSeasonForDate, getTierFromVisits } from "@/lib/membership";

type SuggestionTemplate = {
  id: string;
  title: string;
  body: string;
  enabled: boolean;
};

export default async function SuggestionsPage() {
  const supabase = await createSupabaseServerComponentClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const season = getSeasonForDate(new Date());
  const { count } = await supabase
    .from("attendance_events")
    .select("id", { count: "exact", head: true })
    .eq("event_type", "session")
    .eq("member_id", user?.id ?? "")
    .gte("event_date", season.start.toISOString().slice(0, 10))
    .lte("event_date", season.end.toISOString().slice(0, 10));

  const tier = getTierFromVisits(count ?? 0);

  const { data: templates } = await supabase
    .from("suggestion_templates")
    .select("id,title,body,enabled")
    .eq("enabled", true)
    .order("sort", { ascending: true })
    .returns<SuggestionTemplate[]>();

  // MVP: show all enabled suggestions + a couple tier-based prompts.
  const tierHint =
    tier.key === "license_to_fly"
      ? "Book 2 sessions to reach Basic."
      : tier.key === "basic"
        ? "Try a track fundamentals lesson to unlock new achievements."
        : tier.key === "bronze"
          ? "Add open-water handling and safety drills to your next session."
          : tier.key === "silver"
            ? "Start pacing work: consistent laps and controlled turns."
            : "Consider joining races/events and mentoring newer riders.";

  return (
    <MobileShell title="Suggestions">
      <div className="space-y-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <p className="text-sm font-semibold">Your next step</p>
          <p className="mt-1 text-sm text-zinc-600">{tierHint}</p>
        </div>

        {(templates ?? []).map((s) => (
          <div
            key={s.id}
            className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200"
          >
            <p className="text-base font-semibold tracking-tight">{s.title}</p>
            <p className="mt-1 text-sm text-zinc-600">{s.body}</p>
          </div>
        ))}

        {templates?.length ? null : (
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
            <p className="text-sm text-zinc-600">
              Suggestions will appear here once the database is set up.
            </p>
          </div>
        )}
      </div>
    </MobileShell>
  );
}


