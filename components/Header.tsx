"use client";

import Image from "next/image";
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { useAccountSheet } from "./AccountSheet";
import SiteNavLink from "./SiteNavLink";
import { SITE_NAV, isListPage, sectionOf, type SiteNavItem } from "./siteNav";
import { useAuth } from "@/lib/auth/AuthProvider";
import { ALL_ARTICLES } from "@/app/articles/data";

const LATEST_ARTICLE = [...ALL_ARTICLES].sort((a, b) =>
  a.dateISO < b.dateISO ? 1 : -1,
)[0];

// Class records are daily work in an app of their own, so on wide screens they
// get a button at the end; the other items open lists of pages.
const isButton = (item: SiteNavItem) => item.id === "records";
const HEADER_NAV = [...SITE_NAV.filter((i) => !isButton(i)), ...SITE_NAV.filter(isButton)];

// Shared by the two header buttons so they always match. Drawn 38px tall to sit
// level with the menu text; the ::after keeps the tap area at 44px.
const PILL =
  "relative flex h-[38px] items-center whitespace-nowrap rounded-pill px-4 text-[15px] font-semibold text-white after:absolute after:inset-x-0 after:-inset-y-[3px] after:content-[''] hover:brightness-105 active:translate-y-px";

/** The top of every public page. On phones the main menu is SiteTabBar instead. */
export default function Header() {
  const { openAccountSheet } = useAccountSheet();
  const { user } = useAuth();
  const pathname = usePathname();

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) || user?.email || "";
  const initial = (displayName || "?").trim().charAt(0).toUpperCase();

  if (pathname?.startsWith("/admin")) return null;
  const section = sectionOf(pathname);

  return (
    <>
      {/* Newest article, one still line. Only where people browse: above a
          tool or a game it pulls the eye of the whole class. */}
      {isListPage(pathname) && (
        <div className="flex items-center gap-2 bg-brand px-4 py-1.5 md:px-6 lg:px-0 text-[12.5px] text-white">
          <div className="mx-auto flex w-full max-w-[1160px] items-center gap-2 lg:px-8">
            <Link
              href="/articles"
              className="flex-none rounded-md bg-white/20 px-1.5 py-0.5 text-[10.5px] font-semibold text-white no-underline hover:opacity-90"
            >
              บทความใหม่
            </Link>
            <Link
              href={LATEST_ARTICLE.href}
              className="min-w-0 flex-1 truncate text-white no-underline hover:underline"
            >
              {LATEST_ARTICLE.title}
            </Link>
            <Link
              href="/articles"
              className="flex-none opacity-70 no-underline hover:opacity-100"
              aria-label="ดูบทความทั้งหมด"
            >
              ›
            </Link>
          </div>
        </div>
      )}

      {/* sticky header */}
      <header className="sticky top-0 z-20 border-b border-border bg-white/[.92] px-4 py-2 backdrop-blur-md md:px-6 lg:px-0">
        <div className="mx-auto flex max-w-[1160px] items-center gap-2.5 lg:px-8">
          <Link href="/" className="flex min-h-11 items-center gap-1.5">
            <Image
              src="/assets/khuncool-logo.webp"
              alt=""
              width={30}
              height={30}
              className="flex-none object-contain"
            />
            <span className="font-anuphan text-base font-bold tracking-tight">
              khuncool
            </span>
          </Link>

          <nav aria-label="เมนูหลัก" className="hidden flex-1 items-center gap-0.5 md:flex lg:gap-1.5 lg:pl-4">
            {HEADER_NAV.map((item) => {
              const active = section === item.id;
              return (
                <SiteNavLink
                  key={item.id}
                  item={item}
                  active={active}
                  className={`no-underline ${
                    isButton(item)
                      ? `ml-auto ${PILL} ${active ? "bg-primary-hover" : "bg-primary"}`
                      : `flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 text-[15px] hover:bg-surface-light hover:text-primary lg:px-3 ${active ? "font-bold text-primary-hover" : "font-medium text-ink-secondary"}`
                  }`}
                >
                  {item.title}
                </SiteNavLink>
              );
            })}
          </nav>

          {user ? (
            <Link
              href="/account"
              aria-label="บัญชีของฉัน"
              title={user.email ?? "บัญชีของฉัน"}
              className="ml-auto flex h-11 w-11 flex-none items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white no-underline hover:opacity-90"
            >
              {initial}
            </Link>
          ) : (
            <button
              type="button"
              onClick={openAccountSheet}
              // The brand teal, to stand apart from the purple records button beside
              // it. Same look as the duck race's start button.
              className={`ml-auto flex-none gap-1.5 bg-accent ${PILL}`}
            >
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
              </svg>
              เข้าสู่ระบบ
            </button>
          )}
        </div>
      </header>
    </>
  );
}
