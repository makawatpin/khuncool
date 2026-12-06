/*
 * Link from a public page into the teacher web app (/app).
 *
 * A plain <a>, not <Link>: entering /app has to be a full page load so the
 * AdSense Auto ads script running on the public page does not come along
 * (see components/SiteOnly.tsx). /app is disallowed in robots.txt, so these
 * links cost nothing in crawling.
 */

const ADS_FREE_NOTE = "เต็มจอ ไม่มีโฆษณา";

export default function OpenInAppLink({
  href,
  variant = "pill",
}: {
  /** "/app" or one of its pages, e.g. "/app/attendance". */
  href: string;
  variant?: "pill" | "button";
}) {
  if (variant === "button") {
    return (
      <a
        href={href}
        className="inline-flex items-center gap-2 rounded-btn bg-primary px-5 py-[11px] text-sm font-semibold text-white no-underline shadow-cta hover:bg-primary-hover hover:text-white"
      >
        <span aria-hidden="true">🏠</span>
        เปิดแอปครู
        <span className="font-normal text-white/80">· {ADS_FREE_NOTE}</span>
      </a>
    );
  }
  return (
    <a
      href={href}
      className="mt-2.5 inline-flex items-center gap-1.5 rounded-pill border border-[#C6C9FB] bg-[#F4F4FE] px-3 py-1.5 text-[12.5px] font-semibold text-[#3F41C9] no-underline hover:border-primary md:text-[13px]"
    >
      <span aria-hidden="true">🏠</span>
      เปิดในแอปครู
      <span className="font-normal text-ink-secondary">({ADS_FREE_NOTE})</span>
    </a>
  );
}
