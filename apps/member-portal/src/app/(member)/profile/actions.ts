"use server";

import { z } from "zod";
import { redirect } from "next/navigation";

import { createSupabaseServerActionClient } from "@/lib/supabase/server";
import { makeRandomSlugSuffix, slugify } from "@/lib/slug";

const ProfileSchema = z.object({
  full_name: z.string().trim().min(1).max(80).optional().or(z.literal("")),
  bio: z.string().trim().max(500).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  weekly_email_opt_in: z
    .preprocess((v) => v === "on" || v === "true" || v === true, z.boolean())
    .default(false),
  activity_preference: z
    .enum(["mixed", "racetrack", "flatwater", "waves"])
    .default("mixed"),
  // HTML checkbox submits "on" when checked; otherwise the field is absent.
  // Treat absence as false.
  opt_in_public: z
    .preprocess((v) => v === "on" || v === "true" || v === true, z.boolean())
    .default(false),
});

export async function updateProfile(formData: FormData) {
  const parsed = ProfileSchema.safeParse({
    full_name: String(formData.get("full_name") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    city: String(formData.get("city") ?? ""),
    weekly_email_opt_in: formData.get("weekly_email_opt_in") ?? undefined,
    activity_preference: String(formData.get("activity_preference") ?? "mixed"),
    opt_in_public: formData.get("opt_in_public") ?? undefined,
  });

  if (!parsed.success) {
    redirect("/profile?error=invalid");
  }

  const supabase = await createSupabaseServerActionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: existing } = await supabase
    .from("member_profiles")
    .select("public_slug")
    .eq("id", user.id)
    .maybeSingle();

  const wantsPublic = parsed.data.opt_in_public;
  const hasSlug = Boolean(existing?.public_slug);

  const base =
    (parsed.data.full_name || "").trim() ||
    (user.email ? user.email.split("@")[0] : "member");

  const newSlug =
    wantsPublic && !hasSlug
      ? `${slugify(base)}-${makeRandomSlugSuffix()}`
      : existing?.public_slug ?? null;

  const update = {
    full_name: parsed.data.full_name || null,
    bio: parsed.data.bio || null,
    city: parsed.data.city || null,
    opt_in_public: parsed.data.opt_in_public,
    weekly_email_opt_in: parsed.data.weekly_email_opt_in,
    activity_preference: parsed.data.activity_preference,
    public_slug: newSlug,
  };

  const { error } = await supabase
    .from("member_profiles")
    .update(update)
    .eq("id", user.id);

  if (error) {
    redirect(`/profile?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/profile?saved=1");
}


