import Image from "next/image";
import Link from "@/components/SiteLink";

export type ToolGuideFigure = {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

export type ToolGuideSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  figure?: ToolGuideFigure;
};

/**
 * Long-form teacher guide rendered under a tool. Tool pages were mostly the
 * app itself plus a short how-to, which reads as thin content to Google and
 * AdSense. Each page passes its own sections so no two guides share text.
 * Figures are real captures of the tool (public/assets/guides), so the copy
 * beside them has to describe what the screenshot actually shows.
 */
export default function ToolGuide({
  title,
  intro,
  sections,
  readMore,
}: {
  title: string;
  intro: string;
  sections: ToolGuideSection[];
  readMore?: { label: string; href: string };
}) {
  return (
    <section className="border-t border-border px-4 py-6 md:px-8 md:py-9">
      <h2 className="m-0 mb-2 text-lg md:mb-3 md:text-2xl">{title}</h2>
      <p className="m-0 mb-5 max-w-[68ch] text-[13.5px] leading-[1.75] text-ink-secondary md:text-[15px] md:leading-[1.8]">
        {intro}
      </p>
      <div className="flex max-w-[68ch] flex-col gap-6 md:gap-8">
        {sections.map((s) => (
          <div key={s.heading}>
            <h3 className="m-0 mb-1.5 text-[15px] md:mb-2 md:text-lg">
              {s.heading}
            </h3>
            {s.paragraphs.map((p) => (
              <p
                key={p}
                className="m-0 mb-2.5 text-[13.5px] leading-[1.75] text-ink-secondary md:text-[15px] md:leading-[1.8]"
              >
                {p}
              </p>
            ))}
            {s.bullets && (
              <ul className="m-0 mt-1 flex list-disc flex-col gap-1.5 pl-5 text-[13.5px] leading-[1.7] text-ink-secondary md:text-[15px]">
                {s.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            {s.figure && (
              <figure className="m-0 mt-4">
                <div className="overflow-hidden rounded-2xl border border-border bg-white">
                  <Image
                    src={s.figure.src}
                    width={s.figure.width}
                    height={s.figure.height}
                    alt={s.figure.alt}
                    sizes="(min-width: 768px) 680px, 100vw"
                    className="block h-auto w-full"
                  />
                </div>
                <figcaption className="mt-2 text-[12.5px] leading-[1.6] text-ink-secondary md:text-[13.5px]">
                  {s.figure.caption}
                </figcaption>
              </figure>
            )}
          </div>
        ))}
      </div>
      {readMore && (
        <p className="m-0 mt-6 text-[13.5px] md:text-[15px]">
          <Link href={readMore.href} className="font-semibold text-primary underline">
            {readMore.label}
          </Link>
        </p>
      )}
    </section>
  );
}
