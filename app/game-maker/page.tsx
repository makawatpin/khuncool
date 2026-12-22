import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "@/components/SiteLink";
import ToolGuide, { type ToolGuideSection } from "@/components/ToolGuide";
import GameMakerApp from "./GameMakerApp";

const TITLE = "สร้างเกมจากคำศัพท์ของครู จับคู่ ตอบคำถาม บัตรคำ เรียงอักษร ฟรี | khuncool";
const DESCRIPTION =
  "พิมพ์คำศัพท์หรือโจทย์ของคุณครั้งเดียว แล้วเล่นเป็นเกมจับคู่ ตอบคำถาม บัตรคำพลิก หรือเรียงตัวอักษรบนจอหน้าห้องได้ทันที ใช้ฟรี ไม่ต้องสมัคร วางจาก Excel ได้";
const URL = "https://www.khuncool.com/game-maker";
const OG_IMAGE = {
  url: "https://www.khuncool.com/assets/game-maker/og.jpg",
  width: 1200,
  height: 630,
  alt: "กระดานหน้าห้องที่เล่นได้ 4 เกม จับคู่ ตอบคำถาม บัตรคำพลิก เรียงตัวอักษร จากชุดคำศัพท์ชุดเดียว",
};

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "สร้างเกมออนไลน์",
    "เกมจับคู่คำศัพท์",
    "บัตรคำออนไลน์",
    "เกมตอบคำถาม",
    "สุ่มคำศัพท์",
    "wordwall ฟรี",
    "สื่อการสอนภาษาอังกฤษ",
  ],
  alternates: { canonical: URL },
  openGraph: { type: "website", title: TITLE, description: DESCRIPTION, url: URL, locale: "th_TH", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE.url] },
};

const HOWTO_STEPS = [
  {
    name: "เลือกรูปแบบเกม",
    text: "เลือกว่าจะเล่นเป็นจับคู่ ตอบคำถาม บัตรคำพลิก หรือเรียงตัวอักษร หรือเปิดชุดตัวอย่างมาลองดูก่อนก็ได้",
  },
  {
    name: "เลือกหรือสร้างชุดคำถาม",
    text: "เลือกชุดที่มีอยู่ หรือสร้างชุดใหม่ในหน้าชุดคำถาม พิมพ์ทีละข้อ หรือคัดลอกสองคอลัมน์จาก Excel หรือ Google Sheets มาวางทีเดียว",
  },
  {
    name: "กดเล่นบนจอหน้าห้อง",
    text: "กดเล่นแล้วขยายเต็มจอ ฉายขึ้นโปรเจกเตอร์หรือทีวีให้ทั้งห้องเล่นด้วยกัน",
  },
  {
    name: "สลับเป็นเกมอื่นด้วยชุดเดิม",
    text: "ไม่ต้องพิมพ์ใหม่ เปลี่ยนรูปแบบเกมแล้วเล่นต่อจากชุดคำศัพท์เดิมได้ทันที",
  },
];

const FAQS = [
  {
    q: "ต้องสมัครสมาชิกไหม",
    a: "ไม่ต้อง เปิดหน้านี้แล้วสร้างเกมได้เลย ชุดที่สร้างจะบันทึกไว้ในเครื่องของคุณครู ถ้าอยากใช้ต่อบนเครื่องอื่นให้ล็อกอิน ระบบจะซิงก์ชุดให้ทุกเครื่อง",
  },
  {
    q: "วางคำศัพท์จาก Excel หรือ Google Sheets อย่างไร",
    a: "คัดลอกสองคอลัมน์ (คำกับความหมายหรือโจทย์กับคำตอบ) จาก Excel หรือ Google Sheets แล้วกดวางข้อความในหน้าชุดคำถาม ระบบจะแยกเป็นแถวให้เองเพราะข้อมูลที่คัดลอกมาคั่นด้วยแท็บ ไม่ต้องพิมพ์ทีละข้อ",
  },
  {
    q: "ใช้กับภาษาไทยได้ไหม",
    a: "ได้ ใส่เป็นภาษาไทย อังกฤษ หรือผสมกันก็ได้ เช่น คำศัพท์อังกฤษคู่กับคำแปลไทย สำหรับเกมเรียงตัวอักษร สระบน สระล่าง และวรรณยุกต์จะติดไปกับพยัญชนะเป็นตัวเดียวกัน ไม่ลอยแยก ส่วนสระหน้าและสระหลัง เช่น เ า จะเป็นตัวอักษรแยกให้นักเรียนเรียง",
  },
  {
    q: "ต้องมีกี่ข้อถึงจะเล่นได้",
    a: "เกมจับคู่ต้องมีอย่างน้อย 3 ข้อ เกมตอบคำถามอย่างน้อย 2 ข้อ ส่วนบัตรคำพลิกและเรียงตัวอักษรเริ่มเล่นได้ตั้งแต่ 1 ข้อ แต่ละชุดใส่ได้สูงสุด 200 ข้อ และเก็บได้ 100 ชุด เกมเรียงตัวอักษรใช้คำที่มี 2–14 ตัวอักษร คำที่สั้นหรือยาวกว่านั้นจะถูกข้าม",
  },
  {
    q: "ให้นักเรียนเล่นพร้อมกันบนมือถือของตัวเองได้ไหม",
    a: "ได้ ล็อกอินแล้วกดเล่นสดบนมือถือในหน้าชุดคำถาม เลือกตอบพร้อมกันหรือแข่งจับคู่คำ แล้วให้นักเรียนสแกน QR หรือกรอกรหัสห้อง นักเรียนไม่ต้องสมัครสมาชิก และเข้าเล่นได้เฉพาะตอนที่ครูเปิดห้องอยู่",
  },
  {
    q: "ต่างจาก Wordwall อย่างไร",
    a: "Wordwall เป็นบริการที่มีเทมเพลตเกมให้เลือกหลากหลาย ส่วนเครื่องมือของ khuncool สร้างมาสำหรับครูไทยโดยเฉพาะ ใช้ฟรี ไม่ต้องสมัครสมาชิก เปิดเป็นภาษาไทยทั้งหน้า และเล่นเต็มจอบนโปรเจกเตอร์ได้ทันที มีสี่เกมให้เลือก และส่งชุดเดียวกันไปใช้กับสุ่มคำถามและกระดานป้ายปริศนาได้ ถ้าต้องการเกมรูปแบบอื่นที่ไม่มีที่นี่ ก็ใช้สองที่ควบคู่กันได้",
  },
  {
    q: "ส่งชุดไปเล่นกับเครื่องมืออื่นได้ไหม",
    a: "ได้ ทุกชุดอยู่ในหน้าชุดคำถามที่เดียว กดเล่นกับสุ่มคำถามหรือกระดานป้ายปริศนาได้เลย ชุดเดียวกันจะกลายเป็นคำถามให้สุ่มเรียกนักเรียนตอบ หรือซ่อนไว้หลังป้ายให้นักเรียนเลือกเปิด",
  },
];

const USE_CASES = [
  { icon: "🧩", head: "ทบทวนคำศัพท์ท้ายคาบ", body: "ใส่คำศัพท์ของบทเรียนวันนี้ แล้วให้ทั้งห้องช่วยกันจับคู่คำกับความหมายบนจอ" },
  { icon: "🙋", head: "ตอบคำถามแข่งกันเป็นทีม", body: "ขึ้นโจทย์ทีละข้อพร้อมตัวเลือกจากคำตอบในชุด ใช้เป็นเกมทบทวนก่อนสอบได้" },
  { icon: "🃏", head: "บัตรคำสำหรับเด็กเล็ก", body: "คำตัวใหญ่ แตะเพื่อพลิกดูความหมาย เหมาะกับการท่องคำศัพท์ร่วมกันหน้าห้อง" },
  { icon: "🔤", head: "ฝึกสะกดคำด้วยการเรียงอักษร", body: "สลับตัวอักษรของคำแล้วให้นักเรียนเรียงกลับให้ถูก ช่วยให้จำการสะกดได้แม่นขึ้น" },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://www.khuncool.com/" },
        { "@type": "ListItem", position: 2, name: "เครื่องมือครู", item: "https://www.khuncool.com/tools" },
        { "@type": "ListItem", position: 3, name: "สร้างเกมจากคำศัพท์", item: URL },
      ],
    },
    {
      "@type": "WebApplication",
      name: "สร้างเกมจากคำศัพท์ของครู Khuncool",
      url: URL,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "th",
      description:
        "เครื่องมือสร้างเกมจับคู่ ตอบคำถาม บัตรคำพลิก และเรียงตัวอักษรจากคำศัพท์ของครู ฉายเต็มจอหน้าห้องเรียน ใช้ฟรี ไม่ต้องสมัคร",
      offers: { "@type": "Offer", price: "0", priceCurrency: "THB" },
    },
    {
      "@type": "HowTo",
      name: "วิธีสร้างเกมจากคำศัพท์ด้วย Khuncool",
      description: "ขั้นตอนสร้างเกมจากคำศัพท์ของครู ตั้งแต่เลือกรูปแบบเกมจนสลับเล่นเกมอื่นด้วยชุดเดิม",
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
  ],
};

const GUIDE: ToolGuideSection[] = [
  {
    heading: "พิมพ์ครั้งเดียว เล่นได้สี่เกม",
    paragraphs: [
      "ชุดคำศัพท์หนึ่งชุดคือรายการคำกับความหมาย (หรือโจทย์กับคำตอบ) ที่คุณครูพิมพ์ไว้ครั้งเดียว จากนั้นเลือกได้ว่าจะเล่นเป็นจับคู่ ตอบคำถาม บัตรคำพลิก หรือเรียงตัวอักษร เปลี่ยนเกมได้โดยไม่ต้องพิมพ์ใหม่",
      "การเล่นเกมเดียวซ้ำทุกคาบทำให้นักเรียนเบื่อเร็ว การได้ทบทวนคำเดิมผ่านเกมคนละแบบช่วยให้ห้องยังสนใจอยู่ โดยที่ครูไม่ต้องเตรียมเนื้อหาเพิ่ม",
    ],
  },
  {
    heading: "เกมแต่ละแบบเหมาะกับอะไร",
    paragraphs: ["แต่ละเกมมีจำนวนข้อขั้นต่ำต่างกัน ระบบจะบอกว่าชุดของคุณครูขาดอีกกี่ข้อถ้ายังไม่พอ"],
    bullets: [
      "จับคู่ ต้องมีอย่างน้อย 3 ข้อ เหมาะกับทบทวนคำศัพท์กับความหมายทั้งห้อง",
      "ตอบคำถาม ต้องมีอย่างน้อย 2 ข้อ ตัวเลือกสุ่มมาจากคำตอบอื่นในชุด จึงควรมีคำตอบที่ต่างกัน",
      "บัตรคำพลิก เริ่มได้ที่ 1 ข้อ เหมาะกับท่องคำศัพท์หรือแนะนำคำใหม่",
      "เรียงตัวอักษร เริ่มได้ที่ 1 ข้อ ใช้คำที่มี 2–14 ตัวอักษร คำที่สั้นหรือยาวกว่านั้นจะถูกข้าม เพราะเรียงบนจอไม่สะดวก",
    ],
  },
  {
    heading: "วางจาก Excel หรือ Google Sheets",
    paragraphs: [
      "ถ้าคุณครูมีคำศัพท์อยู่ในตารางแล้ว ไม่ต้องพิมพ์ใหม่ ให้คัดลอกสองคอลัมน์ (คอลัมน์แรกเป็นคำหรือโจทย์ คอลัมน์ที่สองเป็นความหมายหรือคำตอบ) แล้ววางในหน้าชุดคำถาม ข้อมูลที่คัดลอกมาจากตารางจะคั่นด้วยแท็บ ระบบจึงแยกเป็นแถวให้ทันที",
      "ชุดหนึ่งใส่ได้สูงสุด 200 ข้อ และบันทึกได้ 100 ชุด ถ้าชุดเต็มให้ลบชุดเก่าที่ไม่ใช้ก่อน",
    ],
  },
  {
    heading: "บันทึกในเครื่องและซิงก์เมื่อล็อกอิน",
    paragraphs: [
      "ชุดที่สร้างจะถูกบันทึกในเบราว์เซอร์ของเครื่องที่ใช้ ปิดหน้าแล้วกลับมาเปิดใหม่ชุดยังอยู่ ถ้าล็อกอินด้วยบัญชี khuncool ชุดจะซิงก์ไปทุกเครื่องที่ใช้บัญชีเดียวกัน เช่น เตรียมที่บ้านแล้วเปิดจากคอมพิวเตอร์ในห้อง",
    ],
  },
  {
    heading: "เล่นเต็มจอบนโปรเจกเตอร์",
    paragraphs: [
      "เมื่อกดเล่น หน้าจอจะแสดงตัวอักษรขนาดใหญ่ อ่านได้จากหลังห้อง กดขยายเต็มจอได้ทั้งบนคอมพิวเตอร์และแท็บเล็ต ควรลองเปิดชุดสักครั้งบนเครื่องที่จะใช้จริงก่อนเข้าห้อง",
      "ชุดเดียวกันส่งต่อไปใช้กับสุ่มคำถามและกระดานป้ายปริศนาได้ ถ้าอยากให้นักเรียนถูกสุ่มเรียกตอบ หรือเลือกเปิดป้ายคำถามแทนการเล่นเกม",
    ],
  },
];

const PILL_PRIMARY =
  "rounded-pill border border-[#C6C9FB] bg-[#F7F7FE] text-primary px-3.5 py-2 text-[13px] font-semibold no-underline hover:opacity-70";
const PILL =
  "rounded-pill border border-border text-ink px-3.5 py-2 text-[13px] font-semibold no-underline hover:opacity-70";

export default function GameMakerPage() {
  return (
    <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="breadcrumb">
        <div className="flex items-center gap-1.5 px-4 pt-3.5 text-[11.5px] text-ink-faint md:gap-[7px] md:px-8 md:pt-[18px] md:text-[12.5px]">
          <Link href="/" className="text-ink-faint">
            หน้าแรก
          </Link>
          <span aria-hidden="true">›</span>
          <Link href="/tools" className="text-ink-faint">
            เครื่องมือครู
          </Link>
          <span aria-hidden="true">›</span>
          <span className="font-semibold text-ink-secondary" aria-current="page">
            สร้างเกมจากคำศัพท์
          </span>
        </div>
      </nav>

      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          สร้างเกมจากคำศัพท์ของครู
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          เลือกเกม แล้วเลือกชุดคำถามที่จะใช้ ชุดเดียวเล่นได้ทุกเกม ฉายขึ้นจอให้ทั้งห้องเล่นด้วยกัน
        </p>
      </div>

      <div className="px-4 pb-8 md:px-8 md:pb-10">
        <Suspense fallback={null}>
          <GameMakerApp />
        </Suspense>
      </div>

      {/* How to use */}
      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:mb-4 md:text-2xl">วิธีใช้งาน</h2>
        <div className="mt-3 flex flex-col gap-3 md:max-w-[62ch] md:gap-3.5">
          {HOWTO_STEPS.map((s, i) => (
            <div key={s.name} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-[#ECEDFE] text-[12.5px] font-bold text-[#4A46D6] md:h-[30px] md:w-[30px] md:rounded-[10px] md:text-[15px]">
                {i + 1}
              </span>
              <div>
                <div className="mb-0.5 text-sm font-bold md:text-base">{s.name}</div>
                <p className="m-0 text-[13px] leading-[1.7] text-ink-secondary md:text-sm md:leading-[1.75]">
                  {s.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Use cases */}
      <div className="border-t border-border bg-surface-light px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:mb-4 md:text-2xl">ใช้ทำอะไรได้บ้าง</h2>
        <div className="mt-3 flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3.5">
          {USE_CASES.map((u) => (
            <div key={u.head} className="rounded-2xl border border-border bg-surface-card p-3.5 md:p-4">
              <div className="mb-1.5 flex items-center gap-2.5">
                <span className="text-lg md:text-[19px]">{u.icon}</span>
                <span className="text-sm font-bold md:text-[15.5px]">{u.head}</span>
              </div>
              <div className="text-[13px] leading-[1.7] text-ink-secondary md:text-sm md:leading-[1.75]">
                {u.body}
              </div>
            </div>
          ))}
        </div>
      </div>

      <ToolGuide
        title="คู่มือสร้างเกมจากคำศัพท์ของครู"
        intro="คู่มือนี้อธิบายว่าเกมทั้งสี่แบบต่างกันอย่างไร เตรียมคำศัพท์จากตารางอย่างไรให้เร็ว และชุดที่สร้างไว้ถูกเก็บและนำไปใช้ต่อได้อย่างไร"
        sections={GUIDE}
        readMore={{
          label: "อ่านต่อ: Wordwall ฟรีได้แค่ไหน และมีอะไรใช้แทนได้บ้าง",
          href: "/blog/wordwall-free-alternative",
        }}
      />

      {/* FAQ */}
      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:mb-4 md:text-2xl">คำถามที่ครูถามบ่อย</h2>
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

      {/* Related */}
      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:mb-4 md:text-2xl">เครื่องมือที่ใช้คู่กันได้</h2>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/blog/wordwall-free-alternative" className={PILL_PRIMARY}>
            📖 Wordwall ฟรีได้แค่ไหน และมีอะไรใช้แทนได้
          </Link>
          <Link href="/question-sets" className={PILL_PRIMARY}>
            📝 ชุดคำถามของฉัน
          </Link>
          <Link href="/random-question" className={PILL}>
            🎯 สุ่มคำถามหน้าชั้น
          </Link>
          <Link href="/mystery-board" className={PILL}>
            🎁 กระดานป้ายปริศนา
          </Link>
          <Link href="/random-name-picker" className={PILL}>
            🎡 วงล้อสุ่มชื่อนักเรียน
          </Link>
          <Link href="/tools" className={PILL}>
            🧰 เครื่องมือทั้งหมด
          </Link>
        </div>
      </div>
    </main>
  );
}
