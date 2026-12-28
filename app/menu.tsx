"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/families", label: "Families" },
  { href: "/stock", label: "Stock" },
  { href: "/distribution", label: "Distribution" },
  { href: "/report", label: "Report" },
] as const;

export type Screen = (typeof LINKS)[number]["href"];

type SessionInfo = {
  preview: boolean;
  user: { email: string; role: "supervisor" | "volunteer" } | null;
};

async function loadSession(): Promise<SessionInfo> {
  const response = await fetch("/api/session", { cache: "no-store" });
  const body = (await response.json()) as { ok?: boolean } & Partial<SessionInfo>;
  if (!body.ok) throw new Error("No session");
  return { preview: Boolean(body.preview), user: body.user ?? null };
}

function describeSession(session: SessionInfo): string {
  if (session.user === null) return session.preview ? "Preview mode" : "Not signed in";
  const who = `${session.user.email} · ${session.user.role}`;
  return session.preview ? `Preview · ${who}` : who;
}

/** The menu on every screen. `current` is the screen the user is on. */
export default function Menu({ current }: { current: Screen }) {
  const [session, setSession] = useState<SessionInfo | null>(null);

  useEffect(() => {
    let active = true;
    loadSession()
      .then((next) => {
        if (active) setSession(next);
      })
      .catch(() => {
        if (active) setSession(null);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="menu">
      <div className="menu-inner">
        <span className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 13h16a8 8 0 0 1-16 0Z" />
              <path d="M12 13V6" />
              <path d="M12 6c1.8 0 3-1 3.5-2.5C13.7 3.5 12 4.4 12 6Z" />
              <path d="M12 8.5c-1.8 0-3-1-3.5-2.5 1.8 0 3.5.9 3.5 2.5Z" />
            </svg>
          </span>
          <span>Ration Desk</span>
        </span>
        <nav aria-label="Main menu">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} aria-current={link.href === current ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>
        {session !== null ? (
          <span className="user-chip" aria-label="Signed-in user">
            {describeSession(session)}
          </span>
        ) : null}
      </div>
    </header>
  );
}
