import Image from "next/image";
import Link from "@/components/SiteLink";
import ClassBar from "./ClassBar";
import RollCallStatus from "./RollCallStatus";
import { MORE_TOOLS, TASKS } from "./data";

/** Four picture cards, one per job; the buttons go straight to the tool. */
export default function TasksSection() {
  return (
    <section id="tools" className="px-4 pb-1 pt-3 md:px-6 md:pt-4 lg:px-8 lg:pt-5">
      <div className="mb-1.5 flex items-center justify-between md:mb-2.5 lg:mb-[18px]">
        <h2 className="m-0 text-[19px] font-bold md:text-[21px] lg:text-2xl">คาบนี้จะทำอะไร</h2>
        <Link
          href="/tools"
          className="flex min-h-11 flex-none items-center text-[13.5px] font-semibold text-primary-hover lg:text-sm"
        >
          เครื่องมือทั้งหมด ›
        </Link>
      </div>
      <ClassBar />
      <div className="grid grid-cols-2 gap-2.5 md:gap-3.5 lg:grid-cols-4 lg:gap-[18px]">
        {TASKS.map((t) => (
          <div key={t.id} className="flex flex-col overflow-hidden rounded-card border border-border bg-surface-card">
            <Link href={t.href} className="group block text-inherit no-underline">
              <div className="relative aspect-[16/10] overflow-hidden bg-surface-panel">
                <Image
                  src={t.cover}
                  alt=""
                  fill
                  sizes="(max-width: 1023px) 50vw, 270px"
                  className="scale-[1.05] object-cover object-top transition duration-500 group-hover:scale-[1.09]"
                />
              </div>
              <div className="px-2.5 pt-2.5 md:px-3.5">
                <h3 className="m-0 text-[17px] font-bold leading-snug group-hover:text-primary lg:text-lg">{t.title}</h3>
                <p className="m-0 truncate text-[13px] text-ink-secondary lg:text-sm">
                  {t.id === "attendance" ? <RollCallStatus fallback={t.sub} /> : t.sub}
                </p>
              </div>
            </Link>
            <div className={`grid flex-1 content-start gap-1.5 p-2.5 md:gap-2 md:p-3.5 ${t.links.length > 2 ? "grid-cols-2" : ""}`}>
              {t.links.map((l, i) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex min-h-11 items-center justify-center whitespace-nowrap rounded-[10px] px-1 text-[14px] font-semibold no-underline md:text-[15px] ${
                    i === 0 && t.id !== "timer"
                      ? "bg-primary text-white hover:bg-primary-hover"
                      : "bg-[#EFF0FE] text-primary-hover hover:bg-[#E1E3FD]"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 md:mt-3.5 md:grid-cols-4 md:gap-3.5 lg:mt-[18px] lg:gap-[18px]">
        {MORE_TOOLS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="flex min-h-11 items-center justify-between rounded-[10px] bg-white px-3 text-[14px] font-semibold text-ink no-underline hover:text-primary md:text-[15px]"
          >
            {t.label}
            <span className="text-ink-faint" aria-hidden="true">
              ›
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
