import type { ReactNode } from "react";
import Link from "./SiteLink";
import { isAppPath } from "./SiteOnly";
import type { SiteNavItem } from "./siteNav";

/** A main menu link. /app gets a plain <a>, a full page load, so AdSense Auto
 *  ads do not follow into it (see SiteOnly.tsx). */
export default function SiteNavLink({
  item,
  active,
  className,
  children,
}: {
  item: SiteNavItem;
  active: boolean;
  className: string;
  children: ReactNode;
}) {
  const props = { href: item.href, className, "aria-current": active ? ("true" as const) : undefined };
  return isAppPath(item.href) ? <a {...props}>{children}</a> : <Link {...props}>{children}</Link>;
}
