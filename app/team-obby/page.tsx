import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import Image from "next/image";
import TeamObbyApp from "./TeamObbyApp";
import { RaceStateProvider } from "@/components/support/RaceStateProvider";
import SupportStrip from "@/components/support/SupportStrip";

/*
 * A new page with no search history yet, so the copy aims at what teachers
 * already search for when they want a review game for the whole class:
 * "เกมทบทวนบทเรียน", "เกมแข่งขันในห้องเรียน", "เกมตอบคำถามแบ่งทีม" —
 * plus what only this game has: a right answer earns a run through a 3D
 * obstacle course. Laid out like /balloon-darts (how-to, use cases, FAQ,
 * related tools) so the game pages read alike.
 */
const URL = "https://www.khuncool.com/team-obby";

const OG_IMAGE = {
  url: "https://www.khuncool.com/assets/team-obby-og.webp",
  width: 1200,
  height: 675,
  alt: "เกมแข่งทีมผ่านด่าน ตัวละครบล็อกวิ่งกระโดดข้ามด่าน 3 มิติ khuncool",
};

const TITLE = "เกมแข่งทีมผ่านด่าน ตอบคำถามถูกได้วิ่ง เกมทบทวนบทเรียนแบ่งทีม ฟรี | Khuncool";
const DESCRIPTION =
  "เกมทบทวนบทเรียนแบบแข่งทีม ตอบคำถามถูกแล้วตัวแทนทีมได้ออกมาบังคับตัวละคร 3 มิติวิ่งกระโดดข้ามด่าน ทีมแรกที่ถึงเส้นชัยชนะ ใช้ชุดคำศัพท์ของครูหรือครูถามเองก็ได้ เล่นบนเครื่องครูเครื่องเดียว ใช้ฟรี ไม่ต้องติดตั้ง";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    type: "website",
    title: TITLE,
    description:
      "แบ่งทีมตอบคำถาม ตอบถูกได้ออกมาวิ่งผ่านด่าน 3 มิติบนจอหน้าห้อง ทีมแรกที่ถึงเส้นชัยชนะ ใช้ฟรี ไม่ต้องสมัครสมาชิก",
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
    name: "แบ่งทีมและเลือกคำถาม",
    text: "กดตั้งค่า เลือกจำนวนทีม 2 ถึง 4 ทีม ตั้งชื่อทีมได้ แล้วเลือกคำถาม จะใช้ชุดคำศัพท์ที่ทำไว้ในเครื่องมือสร้างเกมจากคำศัพท์ ชุดตัวอย่าง หรือให้ครูถามเองแล้วกดถูกผิดก็ได้",
  },
  {
    name: "เลือกความยาวและความยากของด่าน",
    text: "ด่านสั้น 5 ด่านเล่นได้ราว 15 นาที ด่านยาว 12 ด่านเล่นได้ทั้งคาบ ระดับง่ายเหมาะกับอนุบาลถึง ป.2 แท่นกว้างช่องแคบ ระดับท้าทายมีแท่นเลื่อน ลิฟต์ และช่องกว้างขึ้นสำหรับเด็กโต",
  },
  {
    name: "ผลัดกันตอบทีละทีม",
    text: "แต่ละตา ทีมส่งตัวแทนออกมาที่เครื่องครู เพื่อนในทีมช่วยคิดคำตอบได้ ตอบถูกได้วิ่ง 1 ด่าน ตอบผิดเกมจะเฉลยคำตอบแล้วส่งตาให้ทีมถัดไป",
  },
  {
    name: "บังคับตัวละครวิ่งไปให้ถึงธง",
    text: "นับถอยหลัง 3 2 1 แล้ววิ่งไปให้ถึงธงถัดไปก่อนหมดเวลา บนแท็บเล็ตหรือมือถือกดปุ่มซ้าย ขวา และกระโดดบนจอ บนโน้ตบุ๊กใช้ปุ่มลูกศรกับ Space ตกน้ำแล้วกลับไปเริ่มที่ธงเดิม ทีมแรกที่ถึงเส้นชัยชนะ",
  },
];

const FAQS = [
  {
    q: "ต้องให้นักเรียนมีมือถือหรือแท็บเล็ตคนละเครื่องไหม",
    a: "ไม่ต้อง เกมนี้ออกแบบให้เล่นบนเครื่องครูเครื่องเดียว ต่อขึ้นโปรเจกเตอร์หรือทีวี แล้วให้ตัวแทนแต่ละทีมผลัดกันออกมาเล่นหน้าห้อง ไม่ต้องใช้อินเทอร์เน็ตแรงและไม่ต้องสมัครบัญชีให้นักเรียน",
  },
  {
    q: "ใส่คำถามของตัวเองได้ยังไง",
    a: "ทำชุดคำศัพท์หรือคำถามกับคำตอบในเครื่องมือสร้างเกมจากคำศัพท์อย่างน้อย 4 ข้อ แล้วกลับมาเลือกชุดนั้นในช่องคำถาม เกมจะสร้างตัวเลือก 4 ข้อให้เอง หรือถ้าอยากถามปลายเปิด ให้เลือกครูถามเอง แล้วกดปุ่มตอบถูกหรือยังไม่ถูกเอง",
  },
  {
    q: "เด็กเล็กกระโดดไม่เก่ง จะผ่านด่านได้ไหม",
    a: "ได้ ระดับง่ายมีแท่นกว้างและช่องแคบ ระบบช่วยให้กดกระโดดช้าหรือเร็วไปนิดก็ยังกระโดดได้ ตกน้ำก็แค่กลับไปเริ่มที่ธงเดิมแล้วลองใหม่ได้จนหมดเวลา และครูเลือกเวลาวิ่งได้ 15 20 หรือ 30 วินาที",
  },
  {
    q: "ด่านเหมือนเดิมทุกครั้งไหม",
    a: "ไม่เหมือน ทุกเกมระบบสุ่มด่านใหม่ แต่ทุกทีมวิ่งบนด่านเดียวกันเพื่อความยุติธรรม ทุกด่านที่สุ่มได้ผ่านการทดสอบแล้วว่ากระโดดถึงทุกแท่น",
  },
  {
    q: "ถ้าเด็กกดพลาดหรืออยากให้คะแนนพิเศษ ครูแก้ได้ไหม",
    a: "ได้ ใต้จอเกมมีกระดานคะแนนทีม ครูกดเลื่อนธงของแต่ละทีมไปข้างหน้าหรือถอยหลังได้ ข้ามตาได้ หยุดเกมชั่วคราวได้ และจบการวิ่งตานั้นได้ทันที",
  },
];

const USE_CASES = [
  {
    icon: "🔤",
    head: "ทบทวนคำศัพท์ภาษาอังกฤษ",
    body: "ใส่คำศัพท์กับความหมายหรือรูปอีโมจิ เด็กเลือกคำที่ถูกแล้วได้ออกมาวิ่ง เหมาะกับท้ายบทเรียนหรือก่อนสอบย่อย",
  },
  {
    icon: "➕",
    head: "ฝึกคิดเลขเร็ว",
    body: "ใส่โจทย์บวก ลบ คูณ หาร กับคำตอบ ทั้งทีมช่วยกันคิดก่อนตัวแทนกดตอบ ฝึกคิดเลขโดยไม่รู้สึกเหมือนทำแบบฝึกหัด",
  },
  {
    icon: "🗣️",
    head: "ถามปลายเปิดหน้าชั้น",
    body: "เลือกครูถามเอง แล้วถามอะไรก็ได้ เช่น อธิบายเหตุผลหรือยกตัวอย่าง ครูเป็นคนตัดสินแล้วกดถูกหรือผิด",
  },
  {
    icon: "🏆",
    head: "กิจกรรมแข่งขันท้ายภาค",
    body: "เลือกด่านยาว 12 ด่านแบบท้าทาย ใช้เป็นเกมใหญ่ทั้งคาบ ทุกทีมได้ลุ้นทั้งตอนตอบคำถามและตอนเพื่อนวิ่ง",
  },
];

const NEXT_TOOLS = [
  { title: "สร้างเกมจากคำศัพท์", sub: "ทำชุดคำถามให้เกมนี้", cover: "/assets/tool-covers/game-maker.webp", href: "/game-maker" },
  { title: "สุ่มแบ่งกลุ่ม", sub: "แบ่งทีมก่อนเริ่มแข่ง", cover: "/assets/tool-covers/group-maker.webp", href: "/group-maker" },
  { title: "กระดานคะแนนกลุ่ม", sub: "สะสมคะแนนทีมทั้งเทอม", cover: "/assets/tool-covers/group-scoreboard.webp", href: "/group-scoreboard" },
  { title: "เกมสุ่มเป็ด", sub: "สุ่มว่าทีมไหนเริ่มก่อน", cover: "/assets/tool-covers/duck-race.webp", href: "/duck-race" },
];

const RELATED_TOOLS = [
  {
    icon: "🎮",
    title: "สร้างเกมจากคำศัพท์",
    href: "/game-maker",
    desc: "ทำชุดคำศัพท์หรือคำถามกับคำตอบครั้งเดียว ใช้ได้ทั้งเกมจับคู่ ควิซ แฟลชการ์ด และเกมแข่งทีมผ่านด่านนี้",
  },
  {
    icon: "🔀",
    title: "สุ่มแบ่งกลุ่ม",
    href: "/group-maker",
    desc: "แบ่งนักเรียนเป็น 2 ถึง 4 ทีมแบบสุ่มก่อนเริ่มเกม ไม่ต้องจัดทีมเองให้ใครน้อยใจ",
  },
  {
    icon: "🏆",
    title: "กระดานคะแนนกลุ่ม",
    href: "/group-scoreboard",
    desc: "บันทึกผลทีมที่ชนะแต่ละเกมไว้สะสมคะแนนทั้งเทอม",
  },
  {
    icon: "🎈",
    title: "เกมปาโป่งงานวัด",
    href: "/balloon-darts",
    desc: "ให้ทีมที่ชนะออกมาปาลูกโป่งลุ้นรางวัลต่อ ปัดลูกดอกบนจอเหมือนซุ้มงานวัด",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "เกมแข่งทีมผ่านด่าน Khuncool",
      url: URL,
      image: OG_IMAGE.url,
      applicationCategory: "GameApplication",
      operatingSystem: "Web",
      inLanguage: "th",
      description:
        "เกมทบทวนบทเรียนแบบแข่งทีม ตอบถูกแล้วได้บังคับตัวละครวิ่งผ่านด่าน 3 มิติ เล่นบนเครื่องครูเครื่องเดียว ใช้ฟรี",
      offers: { "@type": "Offer", price: "0", priceCurrency: "THB" },
    },
    {
      "@type": "HowTo",
      name: "วิธีเล่นเกมแข่งทีมผ่านด่านในห้องเรียน",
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
        { "@type": "ListItem", position: 3, name: "เกมแข่งทีมผ่านด่าน", item: URL },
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

export default function TeamObbyPage() {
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
            เกมแข่งทีมผ่านด่าน
          </span>
        </div>
      </nav>

      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          เกมแข่งทีมผ่านด่าน ตอบถูกได้วิ่ง 🏃
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          เกมทบทวนบทเรียนแบบแข่งทีมบนจอหน้าห้อง ทีมไหนตอบคำถามถูก ตัวแทนได้ออกมาบังคับตัวละคร 3 มิติ
          วิ่งกระโดดข้ามด่านไปให้ถึงธงถัดไป ทีมแรกที่ถึงเส้นชัยชนะ ใช้เครื่องครูเครื่องเดียว
          ทั้งโน้ตบุ๊ก แท็บเล็ต หรือมือถือ ใช้ฟรี ไม่ต้องสมัครสมาชิก
        </p>
      </div>

      <RaceStateProvider>
        <div className="px-4 pb-5 md:px-8 md:pb-6">
          <TeamObbyApp />
        </div>

        <section aria-labelledby="next-tools" className="md:px-8">
          <div className="mb-2.5 flex items-baseline justify-between px-4 md:mb-3 md:px-0">
            <h2 id="next-tools" className="m-0 text-base md:text-xl">
              ใช้คู่กับเกมแข่งทีมผ่านด่าน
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
        <h2 className={h2}>วิธีเล่นเกมแข่งทีมผ่านด่านในห้องเรียน</h2>
        <div className="mt-3 flex flex-col gap-3 md:max-w-[62ch] md:gap-3.5">
          {HOWTO_STEPS.map((s, i) => (
            <div key={s.name} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-[#D0FBEF] text-[12.5px] font-bold text-[#0B7A55] md:h-[30px] md:w-[30px] md:rounded-[10px] md:text-[15px]">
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
        <h2 className={h2}>ใช้เกมแข่งทีมผ่านด่านทำอะไรได้บ้าง</h2>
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
          จบเกมแล้ว ใช้เครื่องมือเหล่านี้ต่อในคาบเดียวกันได้ ทุกตัวใช้ฟรี ไม่ต้องติดตั้ง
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
