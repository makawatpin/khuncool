"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** True on the teacher web app (/app and below), not on /apps. */
export function isAppPath(pathname: string | null): boolean {
  return pathname === "/app" || !!pathname?.startsWith("/app/");
}

/*
 * Renders the public site's chrome (header, footer, AdSense) everywhere
 * except the teacher web app under /app, which has its own shell.
 *
 * AdSense Auto ads keep watching the page once their script has loaded, so
 * a client-side hop from a public page into /app would carry ads in with it.
 * Every link into or out of /app is therefore a plain <a> (a full page
 * load), which means this check only ever runs on a fresh document: on /app
 * the script is never loaded at all.
 */
export default function SiteOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isAppPath(pathname)) return null;
  return <>{children}</>;
}
