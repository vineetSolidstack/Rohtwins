"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MAIN = [
  { href: "/", label: "Home" },
  { href: "/workout", label: "Train" },
  { href: "/meals", label: "Meals" },
  { href: "/coach", label: "Coach" },
  { href: "/progress", label: "Progress" },
];

const MORE = [
  { href: "/exercises", label: "Exercises" },
  { href: "/supplements", label: "Supplements" },
  { href: "/admin", label: "Manage content" },
];

export default function Nav() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-6 px-4">
          <Link href="/" className="text-lg font-bold tracking-tight">
            ROH<span className="text-accent">TWINS</span>
          </Link>
          <nav className="hidden flex-1 items-center gap-1 sm:flex">
            {[...MAIN.slice(1), ...MORE].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-2.5 py-1.5 text-sm ${
                  active(l.href) ? "bg-surface-2 text-text" : "text-muted hover:text-text"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur sm:hidden">
        <div className="grid grid-cols-5">
          {MAIN.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex h-14 items-center justify-center text-[13px] font-medium ${
                active(l.href) ? "text-accent" : "text-muted"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
