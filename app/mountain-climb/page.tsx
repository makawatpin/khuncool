import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import Image from "next/image";
import MountainClimbApp from "./MountainClimbApp";
import { RaceStateProvider } from "@/components/support/RaceStateProvider";
import SupportStrip from "@/components/support/SupportStrip";

/*
 * A new page with no Search Console history yet, so the copy aims at the
 * phrases teachers already use for this kind of tool on the duck race and
 * name-wheel pages — "เกมสุ่มชื่อ", "สุ่มชื่อนักเรียน", "สุ่มเลขที่" — plus
 * the one thing only this game has: the climbers pulling each other down.
 * The page is laid out like /duck-race (how-to, use cases, comparison, FAQ,
 * related tools) so both race games read the same to a teacher and to
 * Google.
 */
const URL = "https://www.khuncool.com/mountain-climb";

const OG_IMAGE = {
  url: "https://www.khuncool.com/assets/mountain-climb-og.webp",
  width: 1200,
  height: 675,
  alt: "เกมสุ่มชื่อแข่งปีนเขา นักปีนดึงขาแซงกันขึ้นยอดเขา khuncool",
};

const TITLE = "เกมสุ่มชื่อแข่งปีนเขา ดึงขาแซงกันถึงยอด สุ่มชื่อ-เลขที่ ฟรี | Khuncool";
const DESCRIPTION =
  "เกมสุ่มชื่อนักเรียนออนไลน์แบบแข่งปีนเขา ใส่รายชื่อหรือเลขที่ 1-40 แล้วให้ทุกคนปีนแข่งขึ้นยอด ระหว่างทางมีดึงขาแซงกันให้ลุ้นทั้งห้อง ดูอันดับ 1-3 ฉายเต็มจอได้ ใช้ฟรี ไม่ต้องติดตั้ง";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    type: "website",
    title: TITLE,
    description:
      "ใส่รายชื่อนักเรียนแล้วให้ทุกคนปีนแข่งขึ้นยอดเขา คนข้างหลังดึงขาคนข้างหน้าแซงได้ ลุ้นจนวินาทีสุดท้าย ใช้ฟรี ไม่ต้องสมัครสมาชิก",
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
    name: "ใส่รายชื่อหรือเลขที่นักเรียน",
    text: "พิมพ์ชื่อทีละคนแล้วกด Enter หรือกด ✎ วางหลายชื่อ เพื่อวางรายชื่อทั้งห้องจาก Excel หรือ Google Sheets ทีเดียว ถ้าใช้เลขที่ให้กด 🔢 สุ่มเลขที่ แล้วใส่ 1 ถึง 40 ระบบจะสร้างนักปีนให้ครบทุกเลขที่ หรือเลือกห้องที่บันทึกไว้ในห้องเรียนของฉันก็ได้",
  },
  {
    name: "เลือกความสูงของภูเขา",
    text: "เลื่อนแถบความสูงได้ 5 ระดับ ตั้งแต่เนินเตี้ยไปจนถึงสูงเสียดฟ้า ภูเขาเตี้ยจบไวเหมาะกับการสุ่มระหว่างสอน ภูเขาสูงใช้เวลานานขึ้นและมีจังหวะดึงขาแซงกันมากขึ้น",
  },
  {
    name: "กดเริ่มปีนเขา",
    text: "นับถอยหลัง 3-2-1 แล้วทุกคนเริ่มปีนพร้อมกัน กล้องจะเลื่อนตามคนที่นำ ระหว่างทางคนที่ตามหลังใกล้ ๆ จะเอื้อมไปดึงขาคนข้างหน้าแล้วปีนแซงขึ้นไป มีป้ายบอกว่าใครดึงใคร กดปุ่มเต็มจอเพื่อฉายขึ้นโปรเจกเตอร์",
  },
  {
    name: "ดูผู้ชนะบนยอดเขา",
    text: "คนแรกที่ถึงยอดได้ปักธงสีของตัวเอง ระบบแสดงอันดับ 1-3 พร้อมเวลา และจำนวนครั้งที่แต่ละคนดึงแซง กดปีนอีกรอบหรือเอาคนที่ชนะออกแล้วแข่งต่อได้ทันที",
  },
];

const FAQS = [
  {
    q: "เกมสุ่มชื่อแข่งปีนเขาใช้ฟรีไหม ต้องโหลดโปรแกรมหรือเปล่า",
    a: "ใช้ฟรีทั้งหมด ไม่ต้องโหลดโปรแกรมหรือแอป เปิดหน้าเว็บนี้ผ่านเบราว์เซอร์แล้วเล่นได้ทันที ไม่ต้องสมัครสมาชิก",
  },
  {
    q: "การดึงขาแซงทำให้ผลสุ่มไม่ยุติธรรมไหม",
    a: "ยุติธรรม ใครจะได้ดึงใครเป็นการสุ่มจากคนที่ปีนอยู่ใกล้กันในจังหวะนั้น ทุกคนมีโอกาสเป็นทั้งคนดึงและคนโดนดึงเท่ากัน การดึงขามีไว้ให้ลุ้นและเชียร์ ไม่ได้ช่วยหรือถ่วงใครเป็นพิเศษ ถ้าอยากให้ปีนกันเฉย ๆ ก็ปิดตัวเลือกดึงขาแซงกันได้",
  },
  {
    q: "สุ่มเลขที่นักเรียน 1-30 หรือ 1-40 ทำยังไง",
    a: "กดปุ่ม 🔢 สุ่มเลขที่ เหนือรายชื่อ ใส่เลขที่แรกกับเลขที่สุดท้ายของห้อง แล้วกดใช้ ระบบจะสร้างนักปีนให้ครบทุกเลขที่ ถ้าวันนั้นมีคนขาดให้กดลบเลขที่นั้นออกก่อนเริ่ม",
  },
  {
    q: "ใส่ชื่อได้กี่คน",
    a: "ขั้นต่ำ 2 คนและไม่จำกัดจำนวนสูงสุด ใส่ได้ทั้งห้อง แต่ถ้าเกิน 40 คนตัวละครจะเล็กลงและอ่านชื่อยากขึ้นเมื่อฉายบนจอ",
  },
  {
    q: "เกมปีนเขาต่างจากเกมสุ่มเป็ดยังไง",
    a: "ทั้งสองเกมสุ่มชื่อแบบมีช่วงลุ้นเหมือนกัน เกมสุ่มเป็ดเป็นการว่ายน้ำแข่งเข้าเส้นชัยแบบเรียบ ๆ เหมาะกับเด็กเล็ก ส่วนเกมปีนเขามีจังหวะดึงขาแซงกันให้ห้องเฮทุกครั้ง เหมาะกับห้องที่ชอบเชียร์หรือเด็กโตที่เล่นเกมเป็ดจนชินแล้ว",
  },
  {
    q: "ฉายขึ้นจอโปรเจกเตอร์หรือใช้บนมือถือได้ไหม",
    a: "ได้ทั้งคู่ มีปุ่มเต็มจอสำหรับฉายขึ้นโปรเจกเตอร์หรือทีวีหน้าห้อง ภาพเป็นสัดส่วน 16:9 พอดีจอ และเล่นได้ทั้งบนคอมพิวเตอร์ แท็บเล็ต และมือถือ",
  },
  {
    q: "รายชื่อที่ใส่ไว้จะหายไหมถ้าปิดหน้าเว็บ",
    a: "ไม่หาย ระบบบันทึกรายชื่อและการตั้งค่าไว้ในเบราว์เซอร์ของเครื่องให้อัตโนมัติ เปิดหน้านี้ครั้งหน้าก็ยังเห็นรายชื่อเดิม",
  },
  {
    q: "ปิดเสียงหรือปิดเอฟเฟกต์ได้ไหม",
    a: "ได้ กดปุ่มลำโพงที่มุมขวาบนเพื่อปิดเสียงเพลงและเสียงประกอบ ในตั้งค่าเลือกปิดป้ายชื่อ เอฟเฟกต์ หรือการดึงขาแซงกันได้",
  },
];

const USE_CASES = [
  {
    icon: "❓",
    head: "สุ่มคนตอบคำถามหน้าชั้น",
    body: "แทนการเรียกคนที่ยกมือ ทุกคนต้องพร้อมตอบเพราะไม่รู้ว่าใครจะถึงยอดก่อน และห้องได้เชียร์กันระหว่างรอผล",
  },
  {
    icon: "🔢",
    head: "สุ่มเลขที่นักเรียน",
    body: "ใส่เลขที่ 1-30 หรือ 1-40 แทนรายชื่อ ได้เลขที่ไปกรอกในสมุดเช็กชื่อหรือใบงานต่อได้ทันที",
  },
  {
    icon: "📋",
    head: "สุ่มลำดับการนำเสนอ",
    body: "ใช้อันดับที่ถึงยอดเป็นลำดับออกไปนำเสนอ หรือเอาคนที่ชนะออกแล้วแข่งต่อจนครบทุกกลุ่ม",
  },
  {
    icon: "🏆",
    head: "กิจกรรมท้ายคาบหรือแจกรางวัล",
    body: "ใส่ชื่อของรางวัลหรือชื่อผู้ร่วมสนุก ใช้จับฉลากบนจอให้ทุกคนเห็นผลพร้อมกัน จังหวะดึงขาแซงทำให้ลุ้นจนวินาทีสุดท้าย",
  },
  {
    icon: "👥",
    head: "แข่งระหว่างกลุ่มหรือทีม",
    body: "ใส่ชื่อกลุ่มแทนชื่อนักเรียน ให้แต่ละกลุ่มเชียร์นักปีนของตัวเอง แล้วให้คะแนนกลุ่มที่ถึงยอดก่อน",
  },
  {
    icon: "🤝",
    head: "เกมละลายพฤติกรรมและงานประชุม",
    body: "ใช้สุ่มลำดับพูด สุ่มผู้โชคดี หรือสุ่มคนรับงานในทีม เปิดบนจอใหญ่ให้ทุกคนเห็นได้เลย",
  },
];

const CLIMB_VS_DUCK = [
  {
    icon: "🧗",
    head: "เลือกเกมปีนเขา เมื่อ…",
    points: [
      "อยากให้ห้องลุ้นและเฮไปตลอดทาง ไม่ใช่แค่ตอนจบ",
      "เด็กเล่นเกมเป็ดจนชินแล้ว อยากได้อะไรใหม่",
      "อยากรู้ด้วยว่าใครดึงแซงคนอื่นได้กี่ครั้ง",
    ],
  },
  {
    icon: "🦆",
    head: "เลือกเกมสุ่มเป็ด เมื่อ…",
    points: [
      "สอนเด็กเล็กที่ชอบภาพน่ารักเรียบ ๆ",
      "อยากได้การแข่งที่ไม่มีใครโดนแกล้ง",
      "ต้องการปรับขนาดตัวละครและสีฉากเอง",
    ],
  },
];

const NEXT_TOOLS = [
  { title: "เกมสุ่มเป็ด", sub: "แข่งว่ายน้ำเข้าเส้นชัย", cover: "/assets/tool-covers/duck-race.webp", href: "/duck-race" },
  { title: "วงล้อสุ่มชื่อ", sub: "สุ่มไวเมื่อเวลาน้อย", cover: "/assets/tool-covers/random-name-wheel.webp", href: "/random-name-picker" },
  { title: "สุ่มแบ่งกลุ่ม", sub: "แบ่งทีมต่อจากการสุ่ม", cover: "/assets/tool-covers/group-maker.webp", href: "/group-maker" },
  { title: "กระดานคะแนนกลุ่ม", sub: "ให้คะแนนทีมที่ชนะ", cover: "/assets/tool-covers/group-scoreboard.webp", href: "/group-scoreboard" },
];

const RELATED_TOOLS = [
  {
    icon: "🦆",
    title: "เกมสุ่มเป็ด แข่งเป็ดสุ่มชื่อ",
    href: "/duck-race",
    desc: "เกมสุ่มชื่ออีกแบบที่เป็ดว่ายน้ำแข่งเข้าเส้นชัย ภาพน่ารัก เหมาะกับเด็กประถมต้น",
  },
  {
    icon: "🎡",
    title: "วงล้อสุ่มชื่อนักเรียน",
    href: "/random-name-picker",
    desc: "อยากได้ผลเร็วกว่าการแข่ง ใช้วงล้อสุ่มชื่อหมุนเลือกคนตอบ กันชื่อซ้ำได้",
  },
  {
    icon: "🔀",
    title: "สุ่มแบ่งกลุ่มนักเรียน",
    href: "/group-maker",
    desc: "แบ่งกลุ่มนักเรียนให้เท่า ๆ กันอัตโนมัติ ใช้ต่อจากการสุ่มชื่อได้ทันที",
  },
  {
    icon: "🏆",
    title: "กระดานคะแนนกลุ่ม",
    href: "/group-scoreboard",
    desc: "ให้คะแนนกลุ่มที่ถึงยอดก่อน เห็นอันดับสดระหว่างเรียน กระตุ้นการมีส่วนร่วมได้ทั้งคาบ",
  },
  {
    icon: "⏱️",
    title: "จับเวลาและนับถอยหลัง",
    href: "/timer",
    desc: "ตั้งเวลาทำกิจกรรมหลังสุ่มชื่อ ตัวเลขใหญ่เห็นจากหลังห้อง มีเสียงเตือนเมื่อหมดเวลา",
  },
  {
    icon: "🎯",
    title: "สุ่มคำถามหน้าชั้น",
    href: "/random-question",
    desc: "สุ่มได้คนตอบแล้วสุ่มคำถามต่อ ใส่ชุดคำถามของคุณเองแล้วสุ่มขึ้นจอ",
  },
];

const RELATED_ARTICLES = [
  { title: "เกมสุ่มชื่อนักเรียนที่เล่นได้จริงในคาบเรียน", href: "/blog/random-student-picker-games" },
  { title: "ไอเดียกิจกรรมสุ่มชื่อนักเรียน", href: "/blog/random-name-activities" },
  { title: "10 กิจกรรมเกมเป็ดสุ่มชื่อในห้องเรียน", href: "/blog/duck-race-classroom-activities" },
  { title: "วงล้อสุ่มชื่อ vs เป็ดวิ่งแข่ง เลือกใช้ตัวไหนดี", href: "/blog/wheel-vs-duck-race" },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "เกมสุ่มชื่อแข่งปีนเขา Khuncool",
      url: URL,
      image: OG_IMAGE.url,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "th",
      description:
        "เกมสุ่มชื่อนักเรียนออนไลน์ ให้ทุกคนปีนแข่งขึ้นยอดเขาและดึงขาแซงกันระหว่างทาง ใช้ฟรี ไม่ต้องติดตั้ง",
      offers: { "@type": "Offer", price: "0", priceCurrency: "THB" },
    },
    {
      "@type": "HowTo",
      name: "วิธีสุ่มชื่อนักเรียนด้วยเกมแข่งปีนเขา",
      description: "ขั้นตอนตั้งแต่ใส่รายชื่อหรือเลขที่นักเรียนจนถึงดูผู้ชนะบนยอดเขา",
      inLanguage: "th",
      step: HOWTO_STEPS.map((s, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: s.name,
        text: s.text,
      })),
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
        { "@type": "ListItem", position: 3, name: "เกมสุ่มชื่อแข่งปีนเขา", item: URL },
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

export default function MountainClimbPage() {
  return (
    <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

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
            เกมแข่งปีนเขา
          </span>
        </div>
      </nav>

      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          เกมสุ่มชื่อแข่งปีนเขา ดึงขาแซงกันถึงยอด 🧗
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          ใส่รายชื่อหรือเลขที่นักเรียน แล้วให้ทุกคนปีนแข่งขึ้นยอดเขา
          ระหว่างทางคนที่ตามหลังจะเอื้อมไปดึงขาคนข้างหน้าแล้วแซงขึ้นไป
          ลุ้นกันได้ทั้งห้องจนวินาทีสุดท้าย ใช้ฟรี ไม่ต้องสมัครสมาชิกหรือติดตั้ง
        </p>
      </div>

      <RaceStateProvider>
        <div className="px-4 pb-5 md:px-8 md:pb-6">
          <MountainClimbApp />
        </div>

        <section aria-labelledby="next-tools" className="md:px-8">
          <div className="mb-2.5 flex items-baseline justify-between px-4 md:mb-3 md:px-0">
            <h2 id="next-tools" className="m-0 text-base md:text-xl">
              สุ่มเสร็จแล้ว ใช้ต่อในคาบนี้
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
        <h2 className={h2}>วิธีสุ่มชื่อด้วยเกมแข่งปีนเขา 4 ขั้นตอน</h2>
        <div className="mt-3 flex flex-col gap-3 md:max-w-[62ch] md:gap-3.5">
          {HOWTO_STEPS.map((s, i) => (
            <div key={s.name} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-[#ECEDFE] text-[12.5px] font-bold text-[#4A46D6] md:h-[30px] md:w-[30px] md:rounded-[10px] md:text-[15px]">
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
        <h2 className={h2}>ใช้เกมปีนเขาสุ่มชื่อทำอะไรได้บ้าง</h2>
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
        <h2 className="m-0 mb-1.5 text-lg md:mb-2 md:text-2xl">
          เกมปีนเขากับเกมสุ่มเป็ด เลือกใช้ตัวไหนดี
        </h2>
        <p className={lead}>
          ทั้งสองเกมสุ่มชื่อนักเรียนแบบมีช่วงลุ้นและได้อันดับ 1-3 เหมือนกัน
          ต่างกันที่บรรยากาศ เกมปีนเขามีจังหวะดึงขาแซงกันให้เฮเป็นระยะ
          ส่วนเกมเป็ดเป็นการแข่งแบบเรียบ ๆ เทียบจากข้อเหล่านี้ได้เลย
        </p>
        <div className="mt-3 flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3.5">
          {CLIMB_VS_DUCK.map((c) => (
            <div key={c.head} className={card}>
              <div className="mb-1.5 flex items-center gap-2.5">
                <span className="text-lg md:text-[19px]">{c.icon}</span>
                <span className="text-sm font-bold md:text-[15.5px]">{c.head}</span>
              </div>
              <ul className={`m-0 list-disc pl-5 ${body}`}>
                {c.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          <Link href="/duck-race" className={pill}>
            🦆 เปิดเกมสุ่มเป็ด
          </Link>
          <Link href="/random-name-picker" className={pill}>
            🎡 เปิดวงล้อสุ่มชื่อ
          </Link>
        </div>
      </div>

      <div className="border-t border-border bg-surface-light px-4 py-6 md:px-8 md:py-9">
        <h2 className={h2}>คำถามที่ครูถามบ่อย</h2>
        <div className="flex flex-col gap-2 md:max-w-[62ch] md:gap-[9px]">
          {FAQS.map((f) => (
            <div
              key={f.q}
              className="rounded-2xl border border-border bg-surface-card p-[13px] md:rounded-[15px] md:p-[15px_17px]"
            >
              <div className="mb-1 text-[13.5px] font-semibold leading-snug md:text-[15px]">{f.q}</div>
              <p className="m-0 text-[13px] leading-relaxed text-ink-secondary md:text-sm md:leading-[1.75]">
                {f.a}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-1.5 text-lg md:mb-2 md:text-2xl">
          เครื่องมือครูอื่นที่ใช้คู่กับเกมปีนเขาได้
        </h2>
        <p className={lead}>
          หลังสุ่มชื่อด้วยเกมแข่งปีนเขาแล้ว ใช้เครื่องมือเหล่านี้ต่อในคาบเดียวกันได้
          ทุกตัวใช้ฟรี ไม่ต้องติดตั้ง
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

      <div className="border-t border-border bg-surface-light px-4 py-6 md:px-8 md:py-9">
        <h2 className={h2}>บทความที่เกี่ยวข้อง</h2>
        <div className="flex flex-wrap gap-2.5">
          {RELATED_ARTICLES.map((a) => (
            <Link key={a.href} href={a.href} className={pill}>
              📖 {a.title}
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
