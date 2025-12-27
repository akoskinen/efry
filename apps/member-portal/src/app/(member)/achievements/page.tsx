import { MobileShell } from "@/components/MobileShell";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

type AchievementDefinition = {
  key: string;
  title: string;
  description: string;
};

type MemberAchievement = {
  achievement_key: string;
  status: "locked" | "in_progress" | "achieved";
  achieved_at: string | null;
};

export default async function AchievementsPage() {
  const supabase = await createSupabaseServerComponentClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: defs } = await supabase
    .from("achievement_definitions")
    .select("key,title,description")
    .order("sort", { ascending: true })
    .returns<AchievementDefinition[]>();

  const { data: mine } = await supabase
    .from("member_achievements")
    .select("achievement_key,status,achieved_at")
    .eq("member_id", user?.id ?? "")
    .returns<MemberAchievement[]>();

  const byKey = new Map((mine ?? []).map((a) => [a.achievement_key, a]));

  return (
    <MobileShell title="Achievements">
      <div className="space-y-3">
        {(defs ?? []).map((def) => {
          const status = byKey.get(def.key)?.status ?? "locked";
          const pill =
            status === "achieved"
              ? "bg-emerald-100 text-emerald-900 ring-emerald-200"
              : status === "in_progress"
                ? "bg-amber-100 text-amber-900 ring-amber-200"
                : "bg-zinc-100 text-zinc-800 ring-zinc-200";

          return (
            <div
              key={def.key}
              className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold tracking-tight">
                    {def.title}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">{def.description}</p>
                </div>
                <span
                  className={[
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                    pill,
                  ].join(" ")}
                >
                  {status.replace("_", " ")}
                </span>
              </div>
            </div>
          );
        })}

        {defs?.length ? null : (
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
            <p className="text-sm text-zinc-600">
              Achievements will appear here once the database is set up.
            </p>
          </div>
        )}
      </div>
    </MobileShell>
  );
}


