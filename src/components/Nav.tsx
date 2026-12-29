"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { canManage, signOut, useSession } from "@/lib/store";

const MAIN = [
  { href: "/", label: "Home" },
  { href: "/workout", label: "Train" },
  { href: "/meals", label: "Meals" },
  { href: "/chat", label: "Chat" },
  { href: "/progress", label: "Progress" },
];

export default function Nav() {
  const path = usePathname();
  const session = useSession();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  const signedOut = session.mode === "loading" || (session.mode === "accounts" && !session.user);
  const top = [
    ...MAIN.slice(1).filter((l) => l.href !== "/chat" || session.mode === "accounts"),
    { href: "/exercises", label: "Library" },
    { href: "/supplements", label: "Supplements" },
    ...(canManage(session) ? [{ href: "/admin", label: "Manage" }] : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-4 px-4">
          <Link href="/" className="text-lg font-bold tracking-tight">
            ROH<span className="text-accent">TWINS</span>
          </Link>
          {!signedOut && (
            <nav className="hidden flex-1 items-center gap-1 sm:flex">
              {top.map((l) => (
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
          )}
          <span className="flex-1 sm:hidden" />
          {session.user && (
            <button className="btn btn-ghost btn-sm shrink-0" onClick={() => void signOut()}>
              Sign out
            </button>
          )}
        </div>
        {session.unsynced && (
          <p className="border-t border-line bg-surface-2 px-4 py-1.5 text-center text-xs text-muted" role="status">
            No connection. Your changes are saved on this device and will sync when you are back online.
          </p>
        )}
      </header>

      {!signedOut && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur sm:hidden">
          <div className="grid grid-cols-5">
            {MAIN.map((l) => (l.href === "/chat" && session.mode !== "accounts" ? { href: "/exercises", label: "Library" } : l)).map((l) => (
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
      )}
    </>
  );
}
