"use client";

import Image from "next/image";
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { useAccountSheet } from "./AccountSheet";
import SiteNavLink from "./SiteNavLink";
import { SITE_NAV, isListPage, sectionOf } from "./siteNav";
import { useAuth } from "@/lib/auth/AuthProvider";
import { ALL_ARTICLES } from "@/app/articles/data";

const LATEST_ARTICLE = [...ALL_ARTICLES].sort((a, b) =>
  a.dateISO < b.dateISO ? 1 : -1,
)[0];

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
        <div className="flex items-center gap-2 bg-brand px-3.5 py-1.5 text-[12.5px] text-white">
          <div className="mx-auto flex w-full max-w-[1160px] items-center gap-2">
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
      <header className="sticky top-0 z-20 border-b border-border bg-white/[.92] px-3.5 py-2 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1160px] items-center gap-2.5">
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

          <nav aria-label="เมนูหลัก" className="hidden items-center gap-0.5 md:flex lg:gap-1.5 lg:pl-4">
            {SITE_NAV.map((item) => {
              const active = section === item.id;
              return (
                <SiteNavLink
                  key={item.id}
                  item={item}
                  active={active}
                  className={`flex min-h-11 items-center whitespace-nowrap rounded-lg px-2.5 text-[15px] no-underline hover:bg-surface-light hover:text-primary lg:px-3 ${
                    active ? "font-bold text-primary-hover" : "font-medium text-ink-secondary"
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
              className="ml-auto min-h-11 flex-none rounded-pill border border-border-strong bg-surface-card px-4 text-[14px] font-semibold text-ink hover:border-primary/50 hover:text-primary"
            >
              เข้าสู่ระบบ
            </button>
          )}
        </div>
      </header>
    </>
  );
}
