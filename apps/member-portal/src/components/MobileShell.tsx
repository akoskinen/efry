"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "Home" },
  { href: "/achievements", label: "Achievements" },
  { href: "/suggestions", label: "Suggestions" },
  { href: "/profile", label: "Profile" },
];

export function MobileShell({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-zinc-200">
        <div className="mx-auto max-w-md px-4 py-3">
          <p className="text-xs font-semibold tracking-wide text-zinc-500">
            eFoil Racing ry
          </p>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
            {title ?? "Member Portal"}
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pb-24 pt-4">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-md grid grid-cols-4">
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  "py-3 text-center text-xs font-medium",
                  active ? "text-zinc-950" : "text-zinc-500",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}


