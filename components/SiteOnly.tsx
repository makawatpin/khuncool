"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** True on the teacher web app (/app and below), not on /apps. */
export function isAppPath(pathname: string | null): boolean {
  return pathname === "/app" || !!pathname?.startsWith("/app/");
}

/** True on the pages students join a live room from (/live and below). */
export function isLivePath(pathname: string | null): boolean {
  return pathname === "/live" || !!pathname?.startsWith("/live/");
}

/*
 * Renders the public site's chrome (header, footer, AdSense) everywhere
 * except the teacher web app under /app, which has its own shell, and the
 * live rooms under /live, which children open on their phones: no ads there.
 *
 * AdSense Auto ads keep watching the page once their script has loaded, so
 * a client-side hop from a public page into /app would carry ads in with it.
 * Every link into or out of /app and /live is therefore a plain <a> (a full page
 * load), which means this check only ever runs on a fresh document: there
 * the script is never loaded at all.
 */
export default function SiteOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isAppPath(pathname) || isLivePath(pathname)) return null;
  return <>{children}</>;
}
