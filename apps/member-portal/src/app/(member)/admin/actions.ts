"use server";

import { z } from "zod";
import { redirect } from "next/navigation";

import { getSiteUrl } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerActionClient } from "@/lib/supabase/server";
import { formatSeasonRange, getSeasonForDate, isDateInSeason } from "@/lib/membership";

async function requireAdmin() {
  const supabase = await createSupabaseServerActionClient();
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
  return { user, supabase };
}

const InviteSchema = z.object({
  email: z.string().email(),
});

export async function generateInviteLink(formData: FormData): Promise<{
  ok: true;
  email: string;
  inviteLink: string;
} | {
  ok: false;
  error: string;
}> {
  await requireAdmin();

  const parsed = InviteSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
  });
  if (!parsed.success) {
    return { ok: false, error: "Invalid email address." };
  }

  const admin = createSupabaseAdminClient();
  const { email } = parsed.data;

  // NOTE: Supabase "inviteUserByEmail" may deliver PKCE-style callbacks that
  // require a browser-stored code_verifier, which doesn't exist for admin-created
  // invites. Instead we generate an explicit invite action link that can be sent
  // to the member via any channel (email/SMS/WhatsApp).
  const { data, error } = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: {
      redirectTo: `${getSiteUrl()}/auth/callback`,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  // Mark License To Fly completion date at invite-time (accounts are invited after course completion).
  if (data?.user?.id) {
    await admin
      .from("member_profiles")
      .update({
        license_to_fly_completed_at: new Date().toISOString().slice(0, 10),
      })
      .eq("id", data.user.id);
  }

  return { ok: true, email, inviteLink: data.properties.action_link };
}

const AttendanceSchema = z.object({
  member_id: z.string().uuid(),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(500).optional().or(z.literal("")),
});

export async function addAttendanceEvent(formData: FormData) {
  const { user, supabase } = await requireAdmin();

  const parsed = AttendanceSchema.safeParse({
    member_id: String(formData.get("member_id") ?? ""),
    event_date: String(formData.get("event_date") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });

  if (!parsed.success) redirect("/admin?error=invalid_attendance");

  const eventDate = new Date(`${parsed.data.event_date}T00:00:00Z`);
  const season = getSeasonForDate(eventDate);
  if (!isDateInSeason(eventDate, season)) {
    redirect(
      `/admin?error=${encodeURIComponent(
        `Date is outside the season (${season.label}: ${formatSeasonRange(season)}). Pick a date within the season.`,
      )}`,
    );
  }

  const { error } = await supabase.from("attendance_events").insert({
    member_id: parsed.data.member_id,
    event_date: parsed.data.event_date,
    event_type: "session",
    notes: parsed.data.notes || null,
    created_by: user.id,
  });

  if (error) redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  redirect("/admin?attendance_added=1");
}


