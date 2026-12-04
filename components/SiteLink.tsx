import Link from "next/link";
import type { ComponentProps } from "react";

/*
 * next/link with prefetching OFF unless a caller opts back in.
 *
 * Next prefetches every <Link> that scrolls into view in production, and
 * on this site every one of those is a CDN request (pages are static).
 * One visit to the home page fanned out to 15-30 requests in under a
 * second, which burned through Vercel's free 1M CDN-request quota.
 * Navigation still works; the first click just fetches the page then.
 */
export default function SiteLink({
  prefetch = false,
  ...props
}: ComponentProps<typeof Link>) {
  return <Link prefetch={prefetch} {...props} />;
}
