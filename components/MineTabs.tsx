import Link from "./SiteLink";

const TABS = [
  { title: "รายชื่อ", href: "/classrooms" },
  { title: "ชุดคำถาม", href: "/question-sets" },
  { title: "ลิงก์ที่แชร์", href: "/sets" },
] as const;

/** Joins the three pages of "ห้องของฉัน"; each keeps its own URL. */
export default function MineTabs({ current }: { current: (typeof TABS)[number]["href"] }) {
  return (
    <nav aria-label="ห้องของฉัน" className="mx-auto mb-5 flex w-[min(1120px,calc(100%-32px))] gap-1 border-b border-border-strong">
      {TABS.map((tab) => {
        const active = tab.href === current;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px flex min-h-11 items-center border-b-[3px] px-3 text-[15px] no-underline ${
              active ? "border-primary font-bold text-ink" : "border-transparent font-medium text-ink-secondary hover:text-primary"
            }`}
          >
            {tab.title}
          </Link>
        );
      })}
    </nav>
  );
}
