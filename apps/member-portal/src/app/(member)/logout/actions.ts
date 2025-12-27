"use server";

import { redirect } from "next/navigation";

import { createSupabaseServerActionClient } from "@/lib/supabase/server";

export async function logout() {
  const supabase = await createSupabaseServerActionClient();
  await supabase.auth.signOut();
  redirect("/login");
}


