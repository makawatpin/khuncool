/**
 * The five main menu items, shared by the desktop header and the phone tab
 * bar. Kept free of page data on purpose: the header is on every page, and
 * importing the article and game lists here would ship them everywhere.
 */
export type SiteSection = "teach" | "games" | "records" | "mine" | "articles";

export type SiteNavItem = { id: SiteSection; title: string; href: string };

export const SITE_NAV: readonly SiteNavItem[] = [
  { id: "teach", title: "เครื่องมือครู", href: "/tools" },
  { id: "games", title: "สื่อการสอน", href: "/media" },
  { id: "records", title: "งานประจำชั้น", href: "/app" },
  { id: "mine", title: "ห้องของฉัน", href: "/classrooms" },
  { id: "articles", title: "บทความ", href: "/articles" },
];

/** First match wins, so the record pages under /tools come before /tools. */
const SECTION_PATHS: readonly [string, SiteSection][] = [
  ["/tools/attendance", "records"],
  ["/tools/toothbrushing", "records"],
  ["/tools/milk", "records"],
  ["/tools/homeroom", "records"],
  ["/tools/savings", "records"],
  ["/apps", "records"],
  ["/app", "records"],
  ["/classrooms", "mine"],
  ["/question-sets", "mine"],
  ["/sets", "mine"],
  ["/media", "games"],
  ["/articles", "articles"],
  ["/blog", "articles"],
  ["/shop", "articles"],
  ["/tools", "teach"],
  ["/random-name-picker", "teach"],
  ["/duck-race", "teach"],
  ["/mountain-climb", "teach"],
  ["/balloon-darts", "teach"],
  ["/group-maker", "teach"],
  ["/group-scoreboard", "teach"],
  ["/timer", "teach"],
  ["/classroom-noise-meter", "teach"],
  ["/random-question", "teach"],
  ["/mystery-board", "teach"],
  ["/game-maker", "teach"],
  ["/team-obby", "teach"],
  ["/gift-exchange", "teach"],
];

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/** Which menu item a page belongs to; null for the home page, /about and the like. */
export function sectionOf(pathname: string | null): SiteSection | null {
  if (!pathname) return null;
  return SECTION_PATHS.find(([base]) => under(pathname, base))?.[1] ?? null;
}

const LIST_PAGES = new Set(["/", "/tools", "/apps", "/media", "/classrooms", "/question-sets", "/sets", "/articles", "/shop"]);

/**
 * Pages for finding something: the home page, the hubs and the subject lists.
 * Only these keep the phone tab bar on screen and show the article strip.
 * Tools, games and articles get the whole screen to themselves.
 */
export function isListPage(pathname: string | null): boolean {
  return !!pathname && (LIST_PAGES.has(pathname) || /^\/media\/[^/]+$/.test(pathname));
}
