import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import Image from "next/image";
import BalloonDartsApp from "./BalloonDartsApp";
import { RaceStateProvider } from "@/components/support/RaceStateProvider";
import SupportStrip from "@/components/support/SupportStrip";

/*
 * Launched ahead of Children's Day (วันเด็ก, second Saturday of January), so
 * the copy aims at what teachers search for then — "เกมวันเด็ก", "กิจกรรม
 * วันเด็ก", "เกมปาโป่ง" — as well as the year-round classroom use: prizes,
 * names or roll numbers hidden in balloons. Laid out like the other game
 * pages (how-to, use cases, FAQ, related tools) so they read alike.
 */
const URL = "https://www.khuncool.com/balloon-darts";

const OG_IMAGE = {
  url: "https://www.khuncool.com/assets/balloon-darts-og.webp",
  width: 1200,
  height: 675,
  alt: "เกมปาโป่งงานวัดออนไลน์ ปัดลูกดอกปาลูกโป่งบนจอ khuncool",
};

const TITLE = "เกมปาโป่งงานวัด ปัดลูกดอกลุ้นรางวัล กิจกรรมวันเด็กในห้องเรียน ฟรี | Khuncool";
const DESCRIPTION =
  "เกมปาโป่งออนไลน์แบบงานวัด ซ่อนของรางวัล ชื่อนักเรียน หรือคำถามไว้ในลูกโป่ง ให้เด็กออกมาปัดลูกดอกปาบนจอ ปาแตกแล้วเห็นของข้างใน เหมาะกับวันเด็กและกิจกรรมท้ายคาบ ใช้ฟรี ไม่ต้องติดตั้ง";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    type: "website",
    title: TITLE,
    description:
      "ซุ้มปาโป่งงานวัดบนจอหน้าห้อง ปัดลูกดอกปาลูกโป่ง ปาแตกแล้วลุ้นรางวัลข้างใน ใช้ฟรี ไม่ต้องสมัครสมาชิก",
    url: URL,
    images: [OG_IMAGE],
    locale: "th_TH",
  },
  twitter: {
    card: "summary_large_image",
    images: [OG_IMAGE.url],
  },
};

const HOWTO_STEPS = [
  {
    name: "ใส่ของที่จะซ่อนในลูกโป่ง",
    text: "กดตั้งค่า แล้วพิมพ์บรรทัดละ 1 อย่าง เช่น ขนม สติกเกอร์ หรือได้ปาอีกรอบ ใส่ได้ 4 ถึง 40 ลูก ใส่ ⭐ หน้าบรรทัดไหน ของนั้นจะอยู่ในลูกโป่งสีทอง จะใช้รายชื่อนักเรียนจากห้องเรียนของฉัน หรือใส่เลขที่ 1 ถึง 40 แทนก็ได้",
  },
  {
    name: "เลือกความยากให้เหมาะกับชั้น",
    text: "ระดับง่ายช่วยเบนลูกดอกเข้าหาลูกโป่งเมื่อปาใกล้ ๆ เหมาะกับอนุบาลถึง ป.2 ระดับปกติต้องเล็งเอง ระดับท้าทายลูกโป่งเล็กลงและส่ายไปมา เหมาะกับเด็กโต",
  },
  {
    name: "ให้เด็กออกมาปัดลูกดอก",
    text: "แตะลูกดอกค้างไว้แล้วปัดขึ้นไปที่ลูกโป่ง ปัดแรงลูกดอกไปสูง ปัดเบาลูกดอกตกต่ำ ปัดเอียงลูกดอกก็เบนไปทางนั้น บนกระดานอัจฉริยะหรือแท็บเล็ตใช้นิ้วปัด บนคอมพิวเตอร์ใช้เมาส์กดลากแล้วปล่อย",
  },
  {
    name: "ปาแตกแล้วดูของในลูกโป่ง",
    text: "ลูกโป่งแตกพร้อมเสียงและกระดาษสี แล้วตั๋วรางวัลจะเด้งขึ้นมาบอกว่าข้างในคืออะไร ด้านล่างมีรายการว่าปาแตกอะไรไปแล้วบ้าง ปาครบทุกลูกแล้วกดเติมลูกโป่งใหม่ ระบบจะสลับตำแหน่งให้ใหม่ทุกครั้ง",
  },
];

const FAQS = [
  {
    q: "เกมปาโป่งออนไลน์ใช้ฟรีไหม ต้องโหลดแอปหรือเปล่า",
    a: "ใช้ฟรีทั้งหมด ไม่ต้องโหลดแอปหรือสมัครสมาชิก เปิดหน้าเว็บนี้ในเบราว์เซอร์แล้วเล่นได้ทันที",
  },
  {
    q: "ใช้กับจอโปรเจกเตอร์ที่ไม่ใช่จอสัมผัสได้ไหม",
    a: "ได้ ใช้เมาส์กดที่ลูกดอกแล้วลากขึ้นเร็ว ๆ แล้วปล่อย ลูกดอกจะพุ่งออกไปเหมือนปัดด้วยนิ้ว แต่เด็กต้องออกมาเล่นที่คอมพิวเตอร์ของครู ถ้าห้องมีกระดานอัจฉริยะหรือทีวีจอสัมผัส ให้เด็กใช้นิ้วปัดบนจอได้เลย สนุกที่สุด",
  },
  {
    q: "เด็กเล็กปาไม่โดนเลย ทำยังไงดี",
    a: "เลือกความยากระดับง่าย เมื่อเด็กปาไปใกล้ลูกโป่ง ลูกดอกจะช่วยเบนเข้าหาลูกโป่งที่ใกล้ที่สุดให้เอง เด็กอนุบาลก็ปาแตกได้ และยังรู้สึกว่าปาโดนเอง",
  },
  {
    q: "รู้ไหมว่าของรางวัลอยู่ลูกไหน",
    a: "ไม่รู้ ทุกครั้งที่เติมลูกโป่งใหม่ ระบบจะสุ่มตำแหน่งของทั้งหมด ยกเว้นของที่ติด ⭐ ซึ่งจะอยู่ในลูกโป่งสีทองให้เห็นชัด ๆ เพื่อให้เด็กลุ้นเล็งไปที่ลูกทอง",
  },
  {
    q: "ใช้จัดกิจกรรมวันเด็กได้ยังไงบ้าง",
    a: "เปิดเต็มจอบนจอใหญ่หรือโปรเจกเตอร์ ใส่ของขวัญวันเด็กที่เตรียมไว้ในลูกโป่ง แล้วให้เด็กเข้าแถวออกมาปาคนละลูก ใครปาแตกได้ของในลูกโป่งนั้น บรรยากาศเหมือนซุ้มปาโป่งในงานวัด แต่ไม่ต้องเป่าลูกโป่งหรือใช้ลูกดอกจริงให้อันตราย",
  },
  {
    q: "ใส่ชื่อนักเรียนหรือคำถามแทนของรางวัลได้ไหม",
    a: "ได้ ใส่อะไรก็ได้บรรทัดละ 1 ลูกโป่ง เช่น รายชื่อนักเรียนสำหรับสุ่มคนตอบ คำถามทบทวนบทเรียน หรือภารกิจสนุก ๆ อย่างเต้นท่าไก่ 10 วินาที ถ้าเก็บชุดคำถามไว้ในเว็บแล้ว กดปุ่ม “📝 ชุดคำถาม” ดึงมาใส่ได้เลย",
  },
  {
    q: "รายการที่ใส่ไว้จะหายไหมถ้าปิดหน้าเว็บ",
    a: "ไม่หาย ระบบจำรายการ ความยาก และการเปิดปิดเสียงไว้ในเบราว์เซอร์ของเครื่องนี้ เปิดครั้งหน้าก็ใช้ต่อได้เลย",
  },
];

const USE_CASES = [
  {
    icon: "🎁",
    head: "แจกของขวัญวันเด็ก",
    body: "ใส่ของขวัญที่เตรียมไว้ในลูกโป่ง ให้เด็กออกมาปาคนละลูก ได้บรรยากาศซุ้มงานวัดในห้องเรียนโดยไม่ต้องเตรียมอุปกรณ์จริง",
  },
  {
    icon: "🏅",
    head: "รางวัลท้ายคาบ",
    body: "ให้คนที่ตอบถูกหรือกลุ่มที่ชนะได้ออกมาปา 1 ลูก ใช้แทนการจับฉลากรางวัลได้ทั้งเทอม",
  },
  {
    icon: "🙋",
    head: "สุ่มชื่อคนตอบ",
    body: "ใส่รายชื่อหรือเลขที่นักเรียนในลูกโป่ง ปาแตกลูกไหนคนนั้นตอบ เด็กได้ทั้งลุ้นและได้ฝึกเล็ง",
  },
  {
    icon: "❓",
    head: "ทบทวนบทเรียน",
    body: "ใส่คำถามไว้ในลูกโป่ง ปาแตกได้คำถามไหนก็ตอบข้อนั้น เหมาะกับคาบทบทวนก่อนสอบ",
  },
];

const NEXT_TOOLS = [
  { title: "กระดานคะแนนกลุ่ม", sub: "นับคะแนนทีมที่ปาแตก", cover: "/assets/tool-covers/group-scoreboard.webp", href: "/group-scoreboard" },
  { title: "กระดานป้ายปริศนา", sub: "เปิดป้ายลุ้นรางวัล", cover: "/assets/tool-covers/mystery-board.webp", href: "/mystery-board" },
  { title: "เกมสุ่มเป็ด", sub: "แข่งว่ายน้ำสุ่มชื่อ", cover: "/assets/tool-covers/duck-race.webp", href: "/duck-race" },
  { title: "สุ่มแบ่งกลุ่ม", sub: "แบ่งทีมก่อนแข่งปา", cover: "/assets/tool-covers/group-maker.webp", href: "/group-maker" },
];

const RELATED_TOOLS = [
  {
    icon: "🎁",
    title: "กระดานป้ายปริศนา",
    href: "/mystery-board",
    desc: "อยากให้ลุ้นแบบเปิดป้ายแทนการปา ใช้กระดานป้ายปริศนา ซ่อนรางวัลหรือคำถามไว้หลังป้าย",
  },
  {
    icon: "🏆",
    title: "กระดานคะแนนกลุ่ม",
    href: "/group-scoreboard",
    desc: "แบ่งทีมแข่งปาโป่ง แล้วนับคะแนนทีมบนจอ ทุกคนเห็นอันดับสด",
  },
  {
    icon: "🦆",
    title: "เกมสุ่มเป็ด แข่งเป็ดสุ่มชื่อ",
    href: "/duck-race",
    desc: "สุ่มว่าใครได้ออกมาปาก่อน ด้วยการให้เป็ดว่ายน้ำแข่งเข้าเส้นชัย",
  },
  {
    icon: "🧗",
    title: "เกมสุ่มชื่อแข่งปีนเขา",
    href: "/mountain-climb",
    desc: "เกมสุ่มชื่ออีกแบบ ทุกคนปีนแข่งขึ้นยอดเขาและดึงขาแซงกันให้ทั้งห้องเชียร์",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "เกมปาโป่งงานวัด Khuncool",
      url: URL,
      image: OG_IMAGE.url,
      applicationCategory: "GameApplication",
      operatingSystem: "Web",
      inLanguage: "th",
      description:
        "เกมปาโป่งออนไลน์สำหรับห้องเรียน ปัดลูกดอกปาลูกโป่งบนจอ ปาแตกแล้วเห็นของรางวัล ชื่อ หรือคำถามข้างใน ใช้ฟรี",
      offers: { "@type": "Offer", price: "0", priceCurrency: "THB" },
    },
    {
      "@type": "HowTo",
      name: "วิธีเล่นเกมปาโป่งงานวัดในห้องเรียน",
      inLanguage: "th",
      step: HOWTO_STEPS.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.name, text: s.text })),
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://www.khuncool.com/" },
        { "@type": "ListItem", position: 2, name: "เครื่องมือครู", item: "https://www.khuncool.com/tools" },
        { "@type": "ListItem", position: 3, name: "เกมปาโป่งงานวัด", item: URL },
      ],
    },
  ],
};

const h2 = "m-0 mb-3 text-lg md:mb-4 md:text-2xl";
const lead =
  "m-0 mb-3 max-w-[62ch] text-[13px] leading-[1.7] text-ink-secondary md:mb-4 md:text-sm md:leading-[1.75]";
const card = "rounded-2xl border border-border bg-surface-card p-3.5 md:p-4";
const body = "text-[13px] leading-[1.7] text-ink-secondary md:text-sm md:leading-[1.75]";
const pill =
  "rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70";

export default function BalloonDartsPage() {
  return (
    <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="breadcrumb">
        <div className="flex items-center gap-1.5 px-4 pt-3.5 text-[11.5px] text-ink-faint md:gap-[7px] md:px-8 md:pt-[18px] md:text-[12.5px]">
          <Link href="/" className="text-ink-faint">
            หน้าแรก
          </Link>
          <span>›</span>
          <Link href="/tools" className="text-ink-faint">
            เครื่องมือครู
          </Link>
          <span>›</span>
          <span className="font-semibold text-ink-secondary" aria-current="page">
            เกมปาโป่ง
          </span>
        </div>
      </nav>

      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          เกมปาโป่งงานวัด ปัดลูกดอกลุ้นรางวัล 🎈
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          ซุ้มปาโป่งงานวัดบนจอหน้าห้อง ซ่อนของรางวัล ชื่อนักเรียน หรือคำถามไว้ในลูกโป่ง
          ให้เด็กออกมาปัดลูกดอกปา ปาแตกแล้วตั๋วรางวัลจะบอกว่าข้างในคืออะไร
          เหมาะกับวันเด็กและกิจกรรมท้ายคาบ ใช้ฟรี ไม่ต้องสมัครสมาชิก
        </p>
      </div>

      <RaceStateProvider>
        <div className="px-4 pb-5 md:px-8 md:pb-6">
          <BalloonDartsApp />
        </div>

        <section aria-labelledby="next-tools" className="md:px-8">
          <div className="mb-2.5 flex items-baseline justify-between px-4 md:mb-3 md:px-0">
            <h2 id="next-tools" className="m-0 text-base md:text-xl">
              ใช้คู่กับเกมปาโป่ง
            </h2>
            <Link href="/tools" className="flex-none text-[12.5px] font-semibold text-primary md:text-sm">
              เครื่องมือทั้งหมด ›
            </Link>
          </div>
          <div className="flex snap-x gap-2.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:grid md:grid-cols-4 md:gap-3.5 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
            {NEXT_TOOLS.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className="group block w-[158px] flex-none snap-start overflow-hidden rounded-2xl border border-border bg-surface-card text-inherit no-underline transition hover:-translate-y-0.5 hover:border-primary/40 md:w-auto"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-surface-panel">
                  <Image
                    src={t.cover}
                    alt=""
                    fill
                    sizes="(max-width: 767px) 160px, 260px"
                    className="object-cover transition duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="px-3 pb-3 pt-2">
                  <div className="text-[13.5px] font-semibold leading-snug md:text-[15px]">{t.title}</div>
                  <div className="mt-0.5 text-[11.5px] text-ink-muted md:text-[12.5px]">{t.sub}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <div className="px-4 pb-8 pt-6 md:px-8 md:pb-10">
          <SupportStrip />
        </div>
      </RaceStateProvider>

      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className={h2}>วิธีเล่นเกมปาโป่งในห้องเรียน</h2>
        <div className="mt-3 flex flex-col gap-3 md:max-w-[62ch] md:gap-3.5">
          {HOWTO_STEPS.map((s, i) => (
            <div key={s.name} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-[#FFE4E6] text-[12.5px] font-bold text-[#C8102E] md:h-[30px] md:w-[30px] md:rounded-[10px] md:text-[15px]">
                {i + 1}
              </span>
              <div>
                <div className="mb-0.5 text-sm font-bold md:text-base">{s.name}</div>
                <p className={`m-0 ${body}`}>{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border bg-surface-light px-4 py-6 md:px-8 md:py-9">
        <h2 className={h2}>ใช้เกมปาโป่งทำอะไรได้บ้าง</h2>
        <div className="mt-3 flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3.5">
          {USE_CASES.map((u) => (
            <div key={u.head} className={card}>
              <div className="mb-1.5 flex items-center gap-2.5">
                <span className="text-lg md:text-[19px]">{u.icon}</span>
                <span className="text-sm font-bold md:text-[15.5px]">{u.head}</span>
              </div>
              <div className={body}>{u.body}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className={h2}>คำถามที่ครูถามบ่อย</h2>
        <div className="flex flex-col gap-2 md:max-w-[62ch] md:gap-[9px]">
          {FAQS.map((f) => (
            <div
              key={f.q}
              className="rounded-2xl border border-border bg-surface-card p-[13px] md:rounded-[15px] md:p-[15px_17px]"
            >
              <div className="mb-1 text-[13.5px] font-semibold leading-snug md:text-[15px]">{f.q}</div>
              <p className="m-0 text-[13px] leading-relaxed text-ink-secondary md:text-sm md:leading-[1.75]">{f.a}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border bg-surface-light px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-1.5 text-lg md:mb-2 md:text-2xl">เครื่องมือครูอื่นที่ใช้คู่กันได้</h2>
        <p className={lead}>
          ปาโป่งเสร็จแล้ว ใช้เครื่องมือเหล่านี้ต่อในคาบเดียวกันได้ ทุกตัวใช้ฟรี ไม่ต้องติดตั้ง
        </p>
        <div className="mt-3 flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3.5">
          {RELATED_TOOLS.map((t) => (
            <Link key={t.href} href={t.href} className={`${card} no-underline hover:opacity-70`}>
              <div className="mb-1.5 flex items-center gap-2.5">
                <span className="text-lg md:text-[19px]">{t.icon}</span>
                <span className="text-sm font-bold text-ink md:text-[15.5px]">{t.title}</span>
              </div>
              <div className={body}>{t.desc}</div>
            </Link>
          ))}
        </div>
        <div className="mt-3.5">
          <Link href="/tools" className={pill}>
            🧰 ดูเครื่องมือครูออนไลน์ทั้งหมด
          </Link>
        </div>
      </div>
    </main>
  );
}
