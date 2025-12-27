import { notFound } from "next/navigation";

import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

type PublicProfile = {
  full_name: string | null;
  bio: string | null;
  city: string | null;
  public_slug: string;
};

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerComponentClient();

  const { data } = await supabase
    .from("member_profiles")
    .select("full_name,bio,city,public_slug")
    .eq("public_slug", slug)
    .eq("opt_in_public", true)
    .eq("public_approved", true)
    .maybeSingle()
    .returns<PublicProfile>();

  if (!data) notFound();

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-10">
      <div className="mx-auto max-w-md space-y-4">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
          <p className="text-xs font-semibold tracking-wide text-zinc-500">
            eFoil Racing — Rider Profile
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
            {data.full_name ?? "Member"}
          </h1>
          {data.city ? (
            <p className="mt-1 text-sm text-zinc-600">{data.city}</p>
          ) : null}
        </div>

        {data.bio ? (
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
            <p className="text-sm font-semibold">About</p>
            <p className="mt-2 text-sm text-zinc-700 whitespace-pre-wrap">
              {data.bio}
            </p>
          </div>
        ) : null}

        <p className="text-center text-xs text-zinc-500">
          Hosted on the eFoil Racing member portal.
        </p>
      </div>
    </div>
  );
}


