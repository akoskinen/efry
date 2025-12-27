import { redirect } from "next/navigation";

import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createSupabaseServerComponentClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  redirect(user ? "/dashboard" : "/login");
}
