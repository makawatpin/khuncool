"use client";

import Image from "next/image";
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useAccountSheet } from "@/components/AccountSheet";
import {
  ALL_APP_PAGES,
  CLASS_TOOLS,
  DAILY,
  HOME,
  RECORDS,
  isActive,
  type AppNavItem,
} from "./nav";
import { InstallMenuButton } from "./InstallApp";

/*
 * Shell of the teacher web app: a floating rail on desktop (icons with short
 * names between lg and xl, full names from xl), a top bar and a floating tab
 * bar on phones. Links inside /app use client navigation; links that leave
 * for the public site are plain <a> so the page reloads (see SiteOnly).
 *
 * Surfaces use the "clay" classes in globals.css (.kc-clay, .kc-tile,
 * .kc-press, .kc-btn) in the khuncool palette.
 */

export function Icon({ item, size = 32 }: { item: AppNavItem; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="kc-tile flex flex-none items-center justify-center"
      style={{
        width: size,
        height: size,
        background: item.tint,
        fontSize: size * 0.5,
        borderRadius: Math.round(size * 0.32),
      }}
    >
      {item.icon}
    </span>
  );
}

/* `rail`: in the desktop rail, which shows short names under icons below xl. */
function RailLink({ item, pathname, rail = false }: { item: AppNavItem; pathname: string | null; rail?: boolean }) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={rail ? item.title : undefined}
      className={`flex items-center gap-2.5 rounded-[14px] px-2 py-1.5 text-[14px] no-underline transition-colors ${
        rail ? "flex-col gap-1 px-1 py-2 xl:flex-row xl:gap-2.5 xl:px-2 xl:py-1.5" : ""
      } ${
        active
          ? "bg-primary font-bold text-white shadow-[0_3px_0_#3F41C9]"
          : "font-medium text-ink-secondary hover:bg-[#F4F4FE] hover:text-ink"
      }`}
    >
      <Icon item={item} />
      {rail && (
        <span className="w-full whitespace-nowrap text-center text-[11.5px] leading-tight xl:hidden">{item.short}</span>
      )}
      <span className={`truncate ${rail ? "hidden xl:inline" : ""}`}>{item.title}</span>
    </Link>
  );
}

function RailGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-3 border-t border-border pt-3 xl:mt-4 xl:border-0 xl:pt-0">
      <div className="mb-1.5 hidden px-2 text-[12px] font-semibold text-ink-secondary xl:block">{title}</div>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

function useAccount() {
  const { user, ready } = useAuth();
  const { openAccountSheet } = useAccountSheet();
  const displayName =
    (user?.user_metadata?.full_name as string | undefined) || user?.email || "";
  const initial = (displayName || "?").trim().charAt(0).toUpperCase();
  return { user, ready, displayName, initial, openAccountSheet };
}

function Avatar({ initial, size = 34 }: { initial: string; size?: number }) {
  return (
    <span
      className="flex flex-none items-center justify-center rounded-full bg-brand font-bold text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.12)]"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {initial}
    </span>
  );
}

function AccountRow({ rail = false }: { rail?: boolean }) {
  const { user, ready, displayName, initial, openAccountSheet } = useAccount();
  if (!ready) return <div className="h-11" />;
  if (rail) {
    return user ? (
      <a href="/account" aria-label="บัญชีของฉัน" title={displayName} className="flex justify-center p-1.5">
        <Avatar initial={initial} />
      </a>
    ) : (
      <button type="button" onClick={openAccountSheet} className="kc-btn kc-btn-primary w-full px-1 py-2 text-[12px]">
        เข้าสู่ระบบ
      </button>
    );
  }
  if (!user) {
    return (
      <button type="button" onClick={openAccountSheet} className="kc-btn kc-btn-primary w-full text-[13.5px]">
        เข้าสู่ระบบเพื่อซิงก์ทุกเครื่อง
      </button>
    );
  }
  return (
    <a href="/account" className="flex items-center gap-2.5 rounded-[14px] p-2 no-underline hover:bg-[#F4F4FE]">
      <Avatar initial={initial} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-ink">{displayName}</span>
        <span className="block text-[12px] text-ink-secondary">บัญชีของฉัน</span>
      </span>
    </a>
  );
}

function Brand() {
  return (
    <span className="flex items-center gap-2">
      <Image src="/assets/khuncool-logo.webp" alt="" width={30} height={30} className="flex-none" />
      <span className="hidden font-anuphan text-[15px] font-bold tracking-tight text-ink xl:inline">
        khuncool <span className="font-semibold text-primary">แอปครู</span>
      </span>
    </span>
  );
}

/*
 * The way back to the public site. A plain <a> on purpose: leaving /app
 * reloads the page (see SiteOnly).
 */
function BackToSite({ variant }: { variant: "rail" | "compact" | "bar" | "sheet" }) {
  const label = "กลับหน้าเว็บ khuncool";
  if (variant === "compact") {
    return (
      // eslint-disable-next-line @next/next/no-html-link-for-pages
      <a
        href="/"
        aria-label={label}
        title={label}
        className="kc-btn kc-btn-soft h-10 w-full px-0 text-[18px]"
      >
        <span aria-hidden="true">←</span>
      </a>
    );
  }
  if (variant === "bar") {
    return (
      // eslint-disable-next-line @next/next/no-html-link-for-pages
      <a
        href="/"
        aria-label={label}
        className="kc-btn kc-btn-soft flex-none gap-1 rounded-full px-3 py-1.5 text-[12.5px]"
      >
        <span aria-hidden="true">←</span>
        หน้าเว็บ
      </a>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/" className={`kc-btn kc-btn-soft w-full justify-start text-[13.5px] ${variant === "sheet" ? "mt-3" : ""}`}>
      <span aria-hidden="true">←</span>
      {label}
    </a>
  );
}

function MoreSheet({ onClose, pathname }: { onClose: () => void; pathname: string | null }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const tile = (item: AppNavItem) => {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onClose}
        aria-current={active ? "page" : undefined}
        className={`kc-press flex flex-col items-center gap-1.5 rounded-[18px] px-1 py-3 text-center text-[12.5px] font-semibold no-underline ${
          active ? "bg-[#EEEEFD] text-[#3F41C9] ring-2 ring-primary/40" : "bg-surface-light text-ink"
        }`}
      >
        <Icon item={item} size={40} />
        {item.short}
      </Link>
    );
  };

  return (
    <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="เมนูเพิ่มเติม">
      <button type="button" aria-label="ปิดเมนู" onClick={onClose} className="absolute inset-0 bg-[#1A1D26]/45" />
      <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-[28px] bg-white px-4 pt-3 pb-[calc(18px+env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-border-strong" />
        <h2 className="m-0 mb-2.5 font-anuphan text-[15px] font-bold text-ink">บันทึกอื่น</h2>
        <div className="grid grid-cols-3 gap-2.5">{RECORDS.map(tile)}</div>
        <h2 className="m-0 mt-5 mb-2.5 font-anuphan text-[15px] font-bold text-ink">เครื่องมือหน้าชั้น</h2>
        <div className="grid grid-cols-4 gap-2">{CLASS_TOOLS.map(tile)}</div>
        <div className="mt-5 border-t border-border pt-4">
          <InstallMenuButton className="mb-3" />
          <AccountRow />
          <BackToSite variant="sheet" />
        </div>
      </div>
    </div>
  );
}

const TABS: AppNavItem[] = [HOME, ...DAILY];

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const closeMore = useCallback(() => setMoreOpen(false), []);

  // Links into /app are full page loads so AdSense never loads here. The one
  // way round that is the browser's Back button after a client-side hop out
  // to the public site: Next restores /app without a reload and the Auto ads
  // script, already running, would start placing ads. Reload once to drop it.
  useEffect(() => {
    if (document.querySelector('script[src*="adsbygoogle"]')) window.location.reload();
  }, []);

  const { user, ready, initial, openAccountSheet } = useAccount();
  const current = ALL_APP_PAGES.find((p) => isActive(pathname, p.href)) ?? HOME;
  const moreActive = [...RECORDS, ...CLASS_TOOLS].some((r) => isActive(pathname, r.href));

  return (
    <div className="kc-shell flex min-h-dvh flex-1">
      {/* Desktop rail, floating */}
      <div className="sticky top-0 hidden h-dvh flex-none py-2.5 pl-2 lg:block xl:pl-2.5">
        <aside className="kc-clay flex h-full w-[92px] flex-col px-1.5 py-4 xl:w-[244px] xl:px-3">
          <Link href="/app" aria-label="วันนี้" className="flex justify-center px-2 no-underline xl:block">
            <Brand />
          </Link>
          <nav aria-label="แอปครู" className="mt-3 flex-1 overflow-y-auto">
            <div className="flex flex-col gap-1">
              <RailLink item={HOME} pathname={pathname} rail />
            </div>
            <RailGroup title="บันทึกประจำวัน">
              {DAILY.map((item) => (
                <RailLink key={item.href} item={item} pathname={pathname} rail />
              ))}
            </RailGroup>
            <RailGroup title="บันทึกอื่น">
              {RECORDS.map((item) => (
                <RailLink key={item.href} item={item} pathname={pathname} rail />
              ))}
            </RailGroup>
            <RailGroup title="เครื่องมือหน้าชั้น">
              {CLASS_TOOLS.map((item) => (
                <RailLink key={item.href} item={item} pathname={pathname} rail />
              ))}
            </RailGroup>
          </nav>
          <div className="border-t border-border pt-3">
            <InstallMenuButton className="mb-2.5 hidden xl:block" />
            <div className="xl:hidden">
              <AccountRow rail />
            </div>
            <div className="hidden xl:block">
              <AccountRow />
            </div>
            <div className="mt-2.5 xl:hidden">
              <BackToSite variant="compact" />
            </div>
            <div className="mt-2.5 hidden xl:block">
              <BackToSite variant="rail" />
            </div>
          </div>
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Phone top bar */}
        <header className="sticky top-0 z-20 flex items-center gap-2.5 bg-[#F3F4FB]/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
          <div className="flex h-14 min-w-0 flex-1 items-center gap-2.5">
            <Icon item={current} size={32} />
            <span className="truncate font-anuphan text-[17px] font-bold text-ink">{current.title}</span>
          </div>
          <BackToSite variant="bar" />
          {ready &&
            (user ? (
              <a href="/account" aria-label="บัญชีของฉัน" className="no-underline">
                <Avatar initial={initial} size={34} />
              </a>
            ) : (
              <button
                type="button"
                onClick={openAccountSheet}
                className="kc-btn kc-btn-primary flex-none whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px]"
              >
                เข้าสู่ระบบ
              </button>
            ))}
        </header>

        <main id="kc-app" className="flex-1 pb-[calc(100px+env(safe-area-inset-bottom))] lg:pb-0">
          {children}
        </main>
      </div>

      {/* Phone tab bar, floating */}
      <nav
        aria-label="แอปครู"
        className="kc-clay fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-30 rounded-[24px] px-1.5 py-1.5 lg:hidden"
      >
        <div className="grid grid-cols-5">
          {TABS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-[18px] py-1.5 text-[11.5px] no-underline ${
                  active ? "bg-[#EEEEFD] font-bold text-[#3F41C9]" : "font-medium text-ink-secondary"
                }`}
              >
                <span aria-hidden="true" className="text-[20px] leading-7">
                  {item.icon}
                </span>
                {item.short}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center gap-0.5 rounded-[18px] py-1.5 text-[11.5px] ${
              moreActive ? "bg-[#EEEEFD] font-bold text-[#3F41C9]" : "font-medium text-ink-secondary"
            }`}
          >
            <span aria-hidden="true" className="text-[20px] leading-7">
              ☰
            </span>
            เพิ่มเติม
          </button>
        </div>
      </nav>

      {moreOpen && <MoreSheet onClose={closeMore} pathname={pathname} />}
    </div>
  );
}
