import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

import { mustGetEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { fetchFmiPointForecast } from "@/lib/fmi";
import { getSeasonForDate } from "@/lib/membership";
import { scoreSlotsForSpot } from "@/lib/weather_scoring";

const SPOTS = {
  herttoniemenranta: {
    key: "herttoniemenranta" as const,
    name: "Herttoniemenranta",
    // Approximate; can be adjusted later.
    lat: 60.189,
    lon: 25.055,
  },
  suomenlinna: {
    key: "suomenlinna" as const,
    name: "Suomenlinna (open water)",
    // Approximate Suomenlinna area.
    lat: 60.146,
    lon: 24.987,
  },
};

function requireCronAuth(req: NextRequest) {
  const url = new URL(req.url);
  const secret = url.searchParams.get("secret");
  const header = req.headers.get("authorization");
  const token =
    secret ?? (header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null);
  if (!token || token !== mustGetEnv("CRON_SECRET")) {
    return false;
  }
  return true;
}

function formatSlotLine(slot: {
  startIsoLocal: string;
  endIsoLocal: string;
  summary: string;
  reason: string;
}) {
  return `- ${slot.startIsoLocal} → ${slot.endIsoLocal}: ${slot.summary}\n  ${slot.reason}`;
}

export async function GET(req: NextRequest) {
  if (!requireCronAuth(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const resend = new Resend(mustGetEnv("RESEND_API_KEY"));

  const now = new Date();
  const season = getSeasonForDate(now);

  // Forecast range: next 7 days
  const startTimeIso = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const endTimeIso = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

  // Fetch spot forecasts once per run
  const [hert, suom] = await Promise.all([
    fetchFmiPointForecast({
      lat: SPOTS.herttoniemenranta.lat,
      lon: SPOTS.herttoniemenranta.lon,
      startTimeIso,
      endTimeIso,
      params: ["Temperature", "WindSpeedMS", "WindDirection", "PrecipitationAmount"],
    }),
    fetchFmiPointForecast({
      lat: SPOTS.suomenlinna.lat,
      lon: SPOTS.suomenlinna.lon,
      startTimeIso,
      endTimeIso,
      params: ["Temperature", "WindSpeedMS", "WindDirection", "PrecipitationAmount"],
    }),
  ]);

  // Members who opted in
  const { data: profiles, error: pErr } = await admin
    .from("member_profiles")
    .select("id,full_name,weekly_email_opt_in,activity_preference")
    .eq("weekly_email_opt_in", true);

  if (pErr) {
    return NextResponse.json({ ok: false, error: pErr.message }, { status: 500 });
  }

  const memberIds = (profiles ?? []).map((p: any) => p.id).filter(Boolean);
  const emailById = await getEmailsForUserIds(admin, memberIds);

  const members = (profiles ?? [])
    .map((p: any) => ({ ...p, email: emailById.get(p.id) }))
    .filter((p: any) => Boolean(p.email));
  if (members.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, note: "no opted-in members" });
  }

  // Visits per member for season
  const startDate = season.start.toISOString().slice(0, 10);
  const endDate = season.end.toISOString().slice(0, 10);
  const { data: visitsRows, error: vErr } = await admin
    .from("attendance_events")
    .select("member_id")
    .eq("event_type", "session")
    .gte("event_date", startDate)
    .lte("event_date", endDate);

  if (vErr) {
    return NextResponse.json({ ok: false, error: vErr.message }, { status: 500 });
  }

  const visitCounts = new Map<string, number>();
  for (const row of visitsRows ?? []) {
    visitCounts.set(row.member_id, (visitCounts.get(row.member_id) ?? 0) + 1);
  }

  const from = mustGetEnv("WEEKLY_EMAIL_FROM");
  const replyTo = mustGetEnv("WEEKLY_EMAIL_REPLY_TO");

  let sent = 0;
  const errors: any[] = [];

  for (const m of members) {
    const visitsThisSeason = visitCounts.get(m.id) ?? 0;
    const prefs = {
      wantsWeeklyEmail: true,
      activityPreference: (m.activity_preference ?? "mixed") as
        | "mixed"
        | "racetrack"
        | "flatwater"
        | "waves",
    };

    const slotsH = scoreSlotsForSpot({
      spot: "herttoniemenranta",
      forecast: hert,
      visitsThisSeason,
      prefs,
    }).slice(0, 3);

    const slotsS =
      prefs.activityPreference === "waves" || visitsThisSeason >= 6
        ? scoreSlotsForSpot({
            spot: "suomenlinna",
            forecast: suom,
            visitsThisSeason,
            prefs: { ...prefs, activityPreference: "waves" },
          }).slice(0, 2)
        : [];

    const name = m.full_name || m.email;
    const subject = `eFoil Racing — your best session windows this week`;

    const text = [
      `Hi ${name},`,
      ``,
      `Here are a few suggested eFoil lesson/practice windows for the coming week.`,
      `Reply “YES” to reserve a slot — I’ll confirm availability manually.`,
      ``,
      `Default spot: ${SPOTS.herttoniemenranta.name}`,
      ...slotsH.map(formatSlotLine),
      ``,
      ...(slotsS.length
        ? [
            `Open water / waves (near ${SPOTS.suomenlinna.name})`,
            ...slotsS.map(formatSlotLine),
            ``,
          ]
        : []),
      `Your season visits so far: ${visitsThisSeason} (Season: ${season.label})`,
      ``,
      `Safety note: conditions can change quickly; we’ll confirm the final plan before going out.`,
      ``,
      `— eFoil Racing ry`,
    ].join("\n");

    const html = `<div style="font-family: ui-sans-serif, system-ui; line-height: 1.5;">
      <p>Hi ${escapeHtml(name)},</p>
      <p>Here are a few suggested eFoil lesson/practice windows for the coming week.<br/>
      <strong>Reply “YES”</strong> to reserve a slot — I’ll confirm availability manually.</p>
      <h3 style="margin: 16px 0 8px;">Default spot: ${escapeHtml(
        SPOTS.herttoniemenranta.name,
      )}</h3>
      <ul>${slotsH
        .map(
          (s) =>
            `<li><strong>${escapeHtml(
              `${s.startIsoLocal} → ${s.endIsoLocal}`,
            )}</strong> — ${escapeHtml(s.summary)}<br/><span style="color:#555;">${escapeHtml(
              s.reason,
            )}</span></li>`,
        )
        .join("")}</ul>
      ${
        slotsS.length
          ? `<h3 style="margin: 16px 0 8px;">Open water / waves (near ${escapeHtml(
              SPOTS.suomenlinna.name,
            )})</h3>
        <ul>${slotsS
          .map(
            (s) =>
              `<li><strong>${escapeHtml(
                `${s.startIsoLocal} → ${s.endIsoLocal}`,
              )}</strong> — ${escapeHtml(s.summary)}<br/><span style="color:#555;">${escapeHtml(
                s.reason,
              )}</span></li>`,
          )
          .join("")}</ul>`
          : ""
      }
      <p style="color:#555;">Your season visits so far: ${visitsThisSeason} (Season: ${escapeHtml(
      season.label,
    )})</p>
      <p style="color:#555;">Safety note: conditions can change quickly; we’ll confirm the final plan before going out.</p>
      <p>— eFoil Racing ry</p>
    </div>`;

    try {
      await resend.emails.send({
        from,
        to: m.email,
        subject,
        text,
        html,
        replyTo,
      });
      sent += 1;
    } catch (e: any) {
      errors.push({ member: m.email, error: String(e?.message ?? e) });
    }
  }

  return NextResponse.json({ ok: errors.length === 0, sent, errors });
}

async function getEmailsForUserIds(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  ids: string[],
): Promise<Map<string, string>> {
  const want = new Set(ids);
  const out = new Map<string, string>();

  // MVP: list users and filter by ID. For small member counts this is fine.
  // If you grow beyond this, we can switch to per-user lookups or a dedicated
  // server-side table with restricted access.
  let page = 1;
  const perPage = 1000;

  while (want.size > 0) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(error.message);

    for (const u of data.users) {
      if (!want.has(u.id)) continue;
      if (u.email) out.set(u.id, u.email);
      want.delete(u.id);
    }

    // Stop if we've exhausted available users.
    if (!data.users.length || data.users.length < perPage) break;
    page += 1;
  }

  return out;
}

function escapeHtml(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}


