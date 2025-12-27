import Link from "next/link";

import { LoginForm } from "@/app/login/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200 p-6">
        <div className="space-y-2">
          <p className="text-sm font-semibold tracking-wide text-zinc-500">
            eFoil Racing ry
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Member login
          </h1>
          <p className="text-sm text-zinc-600">
            Enter your email to receive a one-time sign-in link.
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {error ? (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-900 ring-1 ring-rose-200">
              {`Login error: ${error}`}
            </div>
          ) : null}

          <LoginForm />
        </div>

        <div className="mt-6 border-t border-zinc-100 pt-4">
          <p className="text-xs text-zinc-500">
            Accounts are invited after completing the{" "}
            <span className="font-medium text-zinc-700">License To Fly</span>{" "}
            beginner course.
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            <Link className="underline" href="/">
              Back
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}


