"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import SiteNavLink from "./SiteNavLink";
import { SITE_NAV, isListPage, sectionOf, type SiteSection } from "./siteNav";

const ICONS: Record<SiteSection, ReactNode> = {
  teach: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M8 21l4-5 4 5" />
    </>
  ),
  games: (
    <>
      <rect x="3" y="7" width="18" height="11" rx="4" />
      <path d="M8 10.5v4M6 12.5h4M16 11.5v.01M18 14v.01" />
    </>
  ),
  records: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v1M8.5 12.5l2.2 2.2 4.6-4.6" />
    </>
  ),
  mine: (
    <>
      <circle cx="9" cy="9" r="3" />
      <path d="M3.5 19c.6-3.2 2.8-4.8 5.5-4.8s4.9 1.6 5.5 4.8M16 6.5a2.7 2.7 0 0 1 0 5M17.5 14.8c1.7.6 2.7 2 3 4.2" />
    </>
  ),
  articles: <path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" />,
};

/**
 * The main menu on phones. It is the last thing on the page; on list pages it
 * also sticks to the bottom of the screen, while on tools and games it stays
 * at the end so it never covers what is being used.
 */
export default function SiteTabBar() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  const section = sectionOf(pathname);

  return (
    <nav
      aria-label="เมนูหลัก"
      className={`z-20 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden ${
        isListPage(pathname) ? "sticky bottom-0" : ""
      }`}
    >
      <div className="grid grid-cols-5">
        {SITE_NAV.map((item) => {
          const active = section === item.id;
          return (
            <SiteNavLink
              key={item.id}
              item={item}
              active={active}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[12px] no-underline max-[359px]:text-[11px] ${
                active ? "font-bold text-primary-hover" : "font-medium text-ink-secondary"
              }`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[item.id]}
              </svg>
              {item.title}
            </SiteNavLink>
          );
        })}
      </div>
    </nav>
  );
}
