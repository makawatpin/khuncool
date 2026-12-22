"use client";

import Image from "next/image";
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAccountSheet } from "./AccountSheet";
import { useAuth } from "@/lib/auth/AuthProvider";
import { ALL_ARTICLES } from "@/app/articles/data";
import { APPS, TOOLS } from "@/app/tools/data";
import { MEDIA as MEDIA_COMPUTER } from "@/app/media/computer/data";
import { MEDIA as MEDIA_ENGLISH } from "@/app/media/english/data";
import { MEDIA as MEDIA_SOCIAL_STUDIES } from "@/app/media/social-studies/data";
import { SUBJECT_CONTENT } from "@/app/media/subjectContent";
import { AR_MEDIA } from "@/app/media/ar/data";

const LATEST_ARTICLE = [...ALL_ARTICLES].sort((a, b) =>
  a.dateISO < b.dateISO ? 1 : -1,
)[0];

function ArticleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="3" width="13" height="12" rx="1.5" />
      <line x1="5" y1="6.5" x2="13" y2="6.5" />
      <line x1="5" y1="9.5" x2="13" y2="9.5" />
      <line x1="5" y1="12.5" x2="10" y2="12.5" />
    </svg>
  );
}

function ToolsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 4.5a3 3 0 0 0-3.9 3.9l-5.1 5.1a1.4 1.4 0 0 0 2 2l5.1-5.1a3 3 0 0 0 3.9-3.9l-2 2-1.8-.4-.4-1.8 2-2Z" />
    </svg>
  );
}

function ShopIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h10l-.8 7.2a1.5 1.5 0 0 1-1.5 1.3H6.3a1.5 1.5 0 0 1-1.5-1.3L4 6Z" />
      <path d="M6.5 6V4.5a2.5 2.5 0 0 1 5 0V6" />
    </svg>
  );
}

function MediaIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="4" width="13" height="10" rx="1.8" />
      <path d="M7.5 7.2v3.6l3.2-1.8-3.2-1.8Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function AppsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4.5" y="2.5" width="9" height="13" rx="1.8" />
      <line x1="8" y1="12.7" x2="10" y2="12.7" />
    </svg>
  );
}

// Ordered by what visitors come for: things to use first, reading after.
const PILLARS = [
  {
    Icon: ToolsIcon,
    title: "เครื่องมือครู",
    path: "/tools",
    desc: "เกมและเครื่องมือ interactive ที่ใช้ผ่านเว็บได้เลย ไม่ต้องติดตั้ง",
  },
  {
    Icon: MediaIcon,
    title: "สื่อการสอน",
    path: "/media",
    desc: "เกมและสื่อการสอนแยกตามวิชา เปิดฉายขึ้นจอหน้าชั้นได้ทันที",
  },
  {
    Icon: AppsIcon,
    title: "แอปช่วยงานครู",
    path: "/apps",
    desc: "แอปช่วยงานครูใช้ผ่านเว็บ เช่น เช็กชื่อ ออมเงิน จัดกลุ่ม",
  },
  {
    Icon: ArticleIcon,
    title: "บทความ",
    path: "/articles",
    desc: "ข่าวครู รีวิวสินค้า ข่าวอบรมได้เกียรติบัตร และวิธีทำสื่อการสอน",
  },
  {
    Icon: ShopIcon,
    title: "แนะนำสินค้า",
    path: "/shop",
    desc: "คัดของใช้ในห้องเรียนพร้อมลิงก์ซื้อ (Affiliate) จากครูจริง",
  },
];

const NAV_LINKS = PILLARS.map((p) => ({ title: p.title, href: p.path }));

const SUBMENUS: Record<string, { title: string; href: string }[]> = {
  "/tools": TOOLS.map((t) => ({ title: t.title, href: t.href })),
  "/apps": APPS.map((a) => ({ title: a.title, href: a.href })),
};

type MediaSubjectGroup = {
  subject: string;
  subjectHref: string;
  games: { title: string; href: string }[];
};

/** Subjects whose media list lives in SUBJECT_CONTENT; only playable games get a link. */
const subjectGroup = (slug: keyof typeof SUBJECT_CONTENT): MediaSubjectGroup => {
  const content = SUBJECT_CONTENT[slug];
  return {
    subject: content.name,
    subjectHref: `/media/${content.slug}`,
    games: content.resources
      .filter((r): r is typeof r & { href: string } => Boolean(r.href))
      .map((r) => ({ title: r.title, href: r.href })),
  };
};

const MEDIA_SUBMENU: MediaSubjectGroup[] = [
  subjectGroup("mathematics"),
  subjectGroup("science"),
  subjectGroup("thai"),
  {
    subject: "คอมพิวเตอร์",
    subjectHref: "/media/computer",
    games: MEDIA_COMPUTER.map((m) => ({ title: m.title, href: m.href })),
  },
  {
    subject: "ภาษาอังกฤษ",
    subjectHref: "/media/english",
    games: MEDIA_ENGLISH.map((m) => ({ title: m.title, href: m.href })),
  },
  {
    subject: "สังคมศึกษา",
    subjectHref: "/media/social-studies",
    games: MEDIA_SOCIAL_STUDIES.map((m) => ({ title: m.title, href: m.href })),
  },
  {
    subject: "เกม AR",
    subjectHref: "/media/ar",
    games: AR_MEDIA.flatMap((m) => (m.href ? [{ title: m.title, href: m.href }] : [])),
  },
];

export default function Header() {
  const { openAccountSheet } = useAccountSheet();
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedPath, setExpandedPath] = useState<string | null>(null);
  const pathname = usePathname();

  const closeSidebar = () => setSidebarOpen(false);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) || user?.email || "";
  const initial = (displayName || "?").trim().charAt(0).toUpperCase();

  if (pathname?.startsWith("/admin")) return null;

  return (
    <>
      {/* announcement bar */}
      <div className="flex items-center gap-2 bg-brand px-3.5 py-1.5 text-[12.5px] text-white">
        <div className="mx-auto flex w-full max-w-[1160px] items-center gap-2">
          <Link
            href="/articles"
            className="flex-none rounded-md bg-white/20 px-1.5 py-0.5 text-[10.5px] font-semibold text-white no-underline hover:opacity-90"
          >
            บทความใหม่
          </Link>
          {/* One still line. It used to scroll six titles, which pulled the
              eye on every page, tools and games included. */}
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

      {/* sticky header */}
      <header className="sticky top-0 z-20 border-b border-border bg-white/[.92] px-3.5 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1160px] items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="เมนู"
            aria-expanded={sidebarOpen}
            className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-card-sm border border-border bg-surface-card hover:bg-surface-light md:hidden"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="2" y1="4.5" x2="16" y2="4.5" />
              <line x1="2" y1="9" x2="16" y2="9" />
              <line x1="2" y1="13.5" x2="16" y2="13.5" />
            </svg>
          </button>
          <Link href="/" className="flex flex-1 items-center gap-1.5 md:flex-none">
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

          <nav className="hidden flex-1 items-center justify-center gap-0.5 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-2.5 py-2 text-sm text-ink-secondary no-underline hover:bg-surface-light hover:text-primary"
              >
                {link.title}
              </Link>
            ))}
          </nav>

          {/* For everyone: the app works without an account (data stays on
              the device). Plain <a>: entering /app is a full page load so
              AdSense Auto ads do not follow (see components/SiteOnly.tsx). */}
          <a
            href="/app"
            className="flex-none rounded-pill bg-primary px-3.5 py-2 text-[13px] font-semibold text-white no-underline hover:bg-primary-hover"
          >
            แอปครู
          </a>
          {user ? (
            <Link
              href="/account"
              aria-label="บัญชีของฉัน"
              title={user.email ?? "บัญชีของฉัน"}
              className="hidden h-9 w-9 flex-none items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white no-underline hover:opacity-90 md:flex"
            >
              {initial}
            </Link>
          ) : (
            <button
              type="button"
              onClick={openAccountSheet}
              className="hidden rounded-pill border border-border-strong bg-surface-card px-4 py-2 text-[13px] font-semibold text-ink hover:border-primary/50 hover:text-primary md:block"
            >
              เข้าสู่ระบบ
            </button>
          )}
        </div>
      </header>

      {/* mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 md:hidden">
          <button
            type="button"
            aria-label="ปิดเมนู"
            onClick={closeSidebar}
            className="absolute inset-0 bg-black/40"
          />
          <div className="absolute inset-y-0 left-0 flex w-[78%] max-w-[300px] flex-col bg-white shadow-lg">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
              <Image
                src="/assets/khuncool-logo.webp"
                alt=""
                width={26}
                height={26}
                className="flex-none object-contain"
              />
              <span className="font-anuphan text-[15px] font-bold tracking-tight">
                khuncool
              </span>
              <button
                type="button"
                onClick={closeSidebar}
                aria-label="ปิดเมนู"
                className="ml-auto flex h-8 w-8 items-center justify-center text-ink-secondary"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                  <line x1="4" y1="4" x2="14" y2="14" />
                  <line x1="14" y1="4" x2="4" y2="14" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-2">
              {PILLARS.map((p) => {
                const submenu = SUBMENUS[p.path];
                const isMedia = p.path === "/media";
                if (submenu || isMedia) {
                  const expanded = expandedPath === p.path;
                  return (
                    <div key={p.path}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPath((cur) => (cur === p.path ? null : p.path))
                        }
                        aria-expanded={expanded}
                        className={`flex w-full items-center gap-2.5 px-4 py-3 text-left ${
                          expanded ? "bg-surface-light text-primary" : "text-ink"
                        }`}
                      >
                        <p.Icon />
                        <span className="text-sm font-semibold">{p.title}</span>
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 14 14"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={`ml-auto flex-none transition-transform ${expanded ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        >
                          <polyline points="3.5,5 7,8.5 10.5,5" />
                        </svg>
                      </button>
                      {expanded && isMedia && (
                        <div className="flex flex-col pb-1.5">
                          {MEDIA_SUBMENU.map((group) => (
                            <div key={group.subjectHref} className="flex flex-col">
                              <Link
                                href={group.subjectHref}
                                onClick={closeSidebar}
                                className="py-2 pl-11 pr-4 text-[13px] font-semibold text-ink no-underline"
                              >
                                {group.subject}
                              </Link>
                              {group.games.map((g) => (
                                <Link
                                  key={g.href}
                                  href={g.href}
                                  onClick={closeSidebar}
                                  className="py-2 pl-14 pr-4 text-[13px] text-ink-secondary no-underline"
                                >
                                  {g.title}
                                </Link>
                              ))}
                            </div>
                          ))}
                          <Link
                            href={p.path}
                            onClick={closeSidebar}
                            className="py-2 pl-11 pr-4 text-[13px] font-semibold text-primary no-underline"
                          >
                            ดูทั้งหมด ›
                          </Link>
                        </div>
                      )}
                      {expanded && !isMedia && submenu && (
                        <div className="flex flex-col pb-1.5">
                          {submenu.map((s) => (
                            <Link
                              key={s.href}
                              href={s.href}
                              onClick={closeSidebar}
                              className="py-2 pl-11 pr-4 text-[13px] text-ink-secondary no-underline"
                            >
                              {s.title}
                            </Link>
                          ))}
                          <Link
                            href={p.path}
                            onClick={closeSidebar}
                            className="py-2 pl-11 pr-4 text-[13px] font-semibold text-primary no-underline"
                          >
                            ดูทั้งหมด ›
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={p.path}
                    href={p.path}
                    onClick={closeSidebar}
                    className="flex items-center gap-2.5 px-4 py-3 text-ink no-underline"
                  >
                    <p.Icon />
                    <span className="text-sm font-semibold">{p.title}</span>
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-border p-3">
              {user ? (
                <Link
                  href="/account"
                  onClick={closeSidebar}
                  className="flex w-full items-center gap-2.5 rounded-card-sm p-2 text-left no-underline hover:bg-surface-light"
                >
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-[13px] font-bold text-white">
                    {initial}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
                    {displayName}
                  </span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    closeSidebar();
                    openAccountSheet();
                  }}
                  className="w-full rounded-pill bg-primary py-2.5 text-[13px] font-semibold text-white hover:bg-primary-hover"
                >
                  เข้าสู่ระบบ / สมัครสมาชิก
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
