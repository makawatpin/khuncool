import type { ReactNode } from "react";

/**
 * Full-width backgrounds for the parts of the home page. Every colour is a
 * tint or shade of the brand's indigo and teal, and the edges between zones
 * are the hills from the duck race, the game most visitors come for.
 */
const TINTS = {
  hero: "bg-[linear-gradient(180deg,#DDE1FF_0%,#F6F7FF_78%)]",
  tasks: "bg-[linear-gradient(180deg,#D9DDFD_0%,#E6EAFE_100%)]",
  games: "bg-[linear-gradient(180deg,#302E90_0%,#29407F_55%,#12645F_100%)]",
  plain: "bg-white",
  articles: "bg-[linear-gradient(180deg,#D3F2EA_0%,#E6F8F3_100%)]",
  shop: "bg-[#F0F1FC]",
} as const;

/** Colours of the hills at a zone's foot: far ridge, then the near one, which
 *  must match the top of the zone below. */
const HILLS = {
  tasks: { far: "#E7E9FE", near: "#D9DDFD" },
  games: { far: "#B9BFF6", near: "#302E90" },
  articles: { far: "#EAF9F5", near: "#D3F2EA" },
} as const;

function Hills({ into }: { into: keyof typeof HILLS }) {
  const { far, near } = HILLS[into];
  return (
    <svg
      viewBox="0 0 1440 48"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="-mb-px block h-6 w-full md:h-9 lg:h-11"
    >
      <path fill={far} d="M0 26C120 26 170 6 300 6s210 20 340 20S850 3 990 3s190 19 290 19 120-8 160-10V49H0Z" />
      <path fill={near} d="M0 34c130-10 260-14 400-6s250 14 400 6 260-16 400-12 180 12 240 14V49H0Z" />
    </svg>
  );
}

export default function Zone({
  tint,
  hillsInto,
  children,
}: {
  tint: keyof typeof TINTS;
  /** Ends the zone with hills in the colours of this next zone. */
  hillsInto?: keyof typeof HILLS;
  children: ReactNode;
}) {
  return (
    <div className={TINTS[tint]}>
      <div className={`mx-auto max-w-[1160px] ${hillsInto ? "pb-2 lg:pb-3" : "pb-5 md:pb-7 lg:pb-9"}`}>{children}</div>
      {hillsInto && <Hills into={hillsInto} />}
    </div>
  );
}
