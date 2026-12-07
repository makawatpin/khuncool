import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import ToolGuide, { type ToolGuideSection } from "@/components/ToolGuide";
import NoiseMeterApp from "./NoiseMeterApp";

export const metadata: Metadata = {
  title: "เครื่องวัดความดังในห้องเรียน ออนไลน์ ใช้ฟรี | khuncool",
  description:
    "เครื่องวัดระดับเสียงในห้องเรียนแบบเรียลไทม์ ช่วยควบคุมความดังของนักเรียน ใช้ฟรีบนเว็บ ไม่ต้องติดตั้ง",
  keywords: [
    "วัดเสียงในห้องเรียน",
    "เครื่องวัดความดัง",
    "noise meter",
    "classroom noise meter",
    "ควบคุมความดังห้องเรียน",
    "สื่อการสอน",
    "เครื่องมือครู",
  ],
  alternates: {
    canonical: "https://www.khuncool.com/classroom-noise-meter",
  },
  openGraph: {
    type: "website",
    title: "เครื่องวัดความดังในห้องเรียน ออนไลน์ ใช้ฟรี | khuncool",
    description:
      "เครื่องวัดระดับเสียงในห้องเรียนแบบเรียลไทม์ ช่วยควบคุมความดังของนักเรียน ใช้ฟรีบนเว็บ ไม่ต้องติดตั้ง",
    url: "https://www.khuncool.com/classroom-noise-meter",
    locale: "th_TH",
  },
  twitter: {
    card: "summary_large_image",
  },
};

const HOWTO_STEPS = [
  {
    name: "อนุญาตให้เว็บใช้ไมโครโฟน",
    text: "เมื่อเปิดหน้านี้ครั้งแรก เบราว์เซอร์จะขออนุญาตใช้ไมโครโฟน กดอนุญาตเพื่อเริ่มวัดเสียง",
  },
  {
    name: "ดูสถานะจากค่าเฉลี่ยเสียง",
    text: "หน้าจอใช้ค่าเฉลี่ยเสียงย้อนหลัง 2 วินาทีเพื่อลดการแกว่ง พร้อมแสดงสีและอีโมจิเมื่อเสียงใกล้ถึงหรือเกินเกณฑ์",
  },
  {
    name: "ฉายขึ้นจอให้นักเรียนเห็น",
    text: "ฉายหน้าจอขึ้นโปรเจกเตอร์หรือทีวี ให้นักเรียนเห็นระดับเสียงและช่วยกันควบคุมความดังด้วยตัวเอง",
  },
  {
    name: "ปรับระดับเตือนตามกิจกรรม",
    text: "ตั้งระดับเสียงที่ยอมรับได้และเลือกระยะเวลาที่ต้องดังเกินต่อเนื่องก่อนนับ ระบบจะแสดงจำนวนครั้งและเวลาที่ดังเกินรวม",
  },
];

const FAQS = [
  {
    q: "เครื่องวัดเสียงนี้ใช้ฟรีไหม",
    a: "ใช้ฟรีทั้งหมด ไม่ต้องสมัครสมาชิกและไม่ต้องติดตั้งโปรแกรม เปิดผ่านเบราว์เซอร์ได้ทันที",
  },
  {
    q: "มีการอัดเสียงหรือบันทึกข้อมูลไหม",
    a: "ไม่มี ระดับเสียงถูกประมวลผลในเครื่องของผู้ใช้เท่านั้น ไม่มีการอัดเสียงหรือส่งข้อมูลใด ๆ ออกไปนอกเครื่อง",
  },
  {
    q: "ทำไมเบราว์เซอร์ขอสิทธิ์ใช้ไมโครโฟน",
    a: "ต้องใช้ไมโครโฟนเพื่อวัดระดับเสียงในห้องแบบเรียลไทม์ ข้อมูลเสียงจะไม่ถูกบันทึกหรือส่งออกไปที่ใดทั้งสิ้น",
  },
  {
    q: "ใช้บนมือถือหรือแท็บเล็ตได้ไหม",
    a: "ได้ รองรับทั้งคอมพิวเตอร์ แท็บเล็ต และมือถือที่มีไมโครโฟน",
  },
  {
    q: "เหมาะกับกิจกรรมแบบไหน",
    a: "เหมาะกับกิจกรรมกลุ่มที่ต้องการควบคุมความดัง ช่วงทำงานเงียบ หรือช่วงสอบย่อยที่ต้องการความเงียบในห้องเรียน",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "เครื่องวัดเสียงในห้องเรียน Khuncool",
      url: "https://www.khuncool.com/classroom-noise-meter",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "th",
      description:
        "เครื่องวัดระดับเสียงในห้องเรียนแบบเรียลไทม์ออนไลน์ ใช้ฟรี ไม่ต้องติดตั้ง",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "THB",
      },
    },
    {
      "@type": "HowTo",
      name: "วิธีใช้เครื่องวัดเสียงในห้องเรียน Khuncool",
      description:
        "ขั้นตอนการใช้เครื่องวัดเสียงในห้องเรียนออนไลน์ ตั้งแต่อนุญาตไมโครโฟนจนถึงดูผลลัพธ์",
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
        acceptedAnswer: {
          "@type": "Answer",
          text: f.a,
        },
      })),
    },
  ],
};

const USE_CASES = [
  {
    icon: "🔇",
    head: "ควบคุมความดังระหว่างทำงานกลุ่ม",
    body: "ให้นักเรียนเห็นระดับเสียงของตัวเองและช่วยกันควบคุมความดังโดยไม่ต้องให้ครูคอยเตือน",
  },
  {
    icon: "📖",
    head: "ช่วงทำงานเงียบหรืออ่านหนังสือ",
    body: "ใช้เตือนเมื่อระดับเสียงในห้องดังเกินไป เหมาะกับกิจกรรมที่ต้องการสมาธิ",
  },
  {
    icon: "📝",
    head: "ช่วงสอบย่อยหรือทำแบบทดสอบ",
    body: "รักษาความเงียบในห้องระหว่างทำข้อสอบ ลดการรบกวนจากเสียงพูดคุย",
  },
  {
    icon: "🎮",
    head: "ใช้เป็นเกมแข่งความเงียบ",
    body: "จับเวลาแข่งกันว่ากลุ่มไหนควบคุมความเงียบได้นานที่สุด สร้างความสนุกในการฝึกวินัย",
  },
];

/* Explains the meter's own settings and how to calibrate them for a real
   room. Why a teacher would want one is covered in /blog/noise-meter. */
const GUIDE: ToolGuideSection[] = [
  {
    heading: "ตัวเลขบนจอหมายถึงอะไร",
    paragraphs: [
      "ตัวเลขใหญ่กลางจอคือระดับเสียงเฉลี่ยย้อนหลัง 2 วินาที บนสเกล 0 ถึง 100 ไม่ใช่ค่าเดซิเบลจากเครื่องวัดมาตรฐาน ตัวเลขเดียวกันอาจหมายถึงความดังจริงต่างกันได้ ขึ้นกับไมโครโฟนของแต่ละเครื่องและระยะห่างจากนักเรียน จึงควรใช้ตัวเลขนี้เปรียบเทียบความดังในห้องเดียวกัน ไม่ใช่เทียบข้ามห้องหรือข้ามเครื่อง",
      "การใช้ค่าเฉลี่ย 2 วินาทีทำให้ตัวเลขไม่กระโดดตามเสียงสั้น ๆ อย่างเสียงเก้าอี้ลากหรือเสียงไอ หน้าจอจึงสะท้อนบรรยากาศของห้องจริง ๆ มากกว่าเสียงที่ดังแวบเดียว",
    ],
    figure: {
      src: "/assets/guides/noise-meter-live.webp",
      width: 1248,
      height: 722,
      alt: "หน้าจอเครื่องวัดเสียงในห้องเรียนขณะวัด แสดงระดับเสียง 8 สถานะเงียบมาก เยี่ยม พร้อมแผงตั้งค่าความไวไมโครโฟน เกณฑ์ความดัง และเวลานับเมื่อดังเกินต่อเนื่อง",
      caption: "ค่าเริ่มต้นเมื่อเปิดใช้ครั้งแรก: ความไวไมโครโฟน 100% เกณฑ์ความดัง 40% และนับเมื่อดังเกินต่อเนื่อง 3 วินาที ด้านบนขวาคือสถิติเวลาที่ดังเกินรวมและจำนวนครั้ง",
    },
  },
  {
    heading: "ตั้งค่าให้เข้ากับห้องของคุณใน 3 ขั้น",
    paragraphs: [
      "ค่าเริ่มต้นใช้ได้กับห้องเรียนทั่วไป แต่ห้องที่ใหญ่ เครื่องวางไกลนักเรียน หรือมีเสียงพัดลมตลอดเวลา ควรปรับก่อนใช้จริง ใช้เวลาไม่ถึงสองนาทีในวันแรก ระบบจะจำค่าที่ตั้งไว้ในเบราว์เซอร์ให้ใช้ต่อในคาบหน้า",
    ],
    bullets: [
      "ความไวไมโครโฟน: ถ้าห้องคุยกันปกติแต่ตัวเลขแทบไม่ขยับ แปลว่าเครื่องอยู่ไกลเกินไป เพิ่มความไวได้ถึง 500% จนตัวเลขตอนคุยกันเบา ๆ อยู่ราว 20–30",
      "เกณฑ์ความดัง: ให้นักเรียนลองคุยกันด้วยเสียงที่ครูยอมรับได้สัก 10 วินาที สังเกตตัวเลข แล้วตั้งเกณฑ์สูงกว่านั้นเล็กน้อย เกณฑ์ตั้งได้ตั้งแต่ 10% ถึง 90%",
      "นับเมื่อดังเกินต่อเนื่อง: เลือก 1, 2, 3 หรือ 5 วินาที เสียงที่ดังเกินสั้นกว่านี้จะไม่ถูกนับเป็นหนึ่งครั้ง ห้องที่มีเสียงหัวเราะหรือเสียงหนังสือตกบ่อย ควรใช้ 3–5 วินาที เพื่อไม่ให้ระบบนับเรื่องที่ไม่ได้ตั้งใจ",
    ],
  },
  {
    heading: "ใช้เกณฑ์ต่างกันตามกิจกรรม",
    paragraphs: [
      "ห้องเรียนที่ดีไม่จำเป็นต้องเงียบตลอดเวลา งานกลุ่มที่นักเรียนกำลังคุยแลกเปลี่ยนกันจริงย่อมดังกว่าช่วงทำแบบฝึกหัดเดี่ยว ถ้าใช้เกณฑ์เดียวทั้งคาบ ช่วงงานกลุ่มจะดังเกินตลอดจนนักเรียนเลิกสนใจจอ หรือช่วงทำงานเงียบจะไม่มีวันดังเกินเลย",
      "ลองตั้งเกณฑ์สูงสำหรับงานกลุ่ม แล้วลดลงเมื่อเปลี่ยนเป็นงานเดี่ยวหรือช่วงสอบย่อย บอกนักเรียนทุกครั้งว่าตอนนี้ใช้ระดับไหน ใช้เวลาไม่กี่สัปดาห์ นักเรียนจะเริ่มรู้เองว่ากิจกรรมแบบไหนควรใช้เสียงระดับไหน",
    ],
  },
  {
    heading: "ใช้สถิติให้เป็นเป้าหมายร่วมของห้อง",
    paragraphs: [
      "แผงด้านบนขวาแสดง “เวลาดังเกินรวม” และ “ดังเกินทั้งหมด” ว่ากี่ครั้ง ตัวเลขเหล่านี้ใช้ได้ดีที่สุดเมื่อเป็นเป้าหมายของทั้งห้อง ไม่ใช่หลักฐานลงโทษ เช่น ตกลงกันว่าถ้าทั้งคาบดังเกินไม่เกินสามครั้ง ห้องได้เลือกเกมท้ายคาบ แล้วกด “ล้างสถิติ” เมื่อเริ่มกิจกรรมใหม่",
      "หลีกเลี่ยงการใช้เครื่องวัดเสียงชี้ตัวนักเรียนรายคน ไมโครโฟนแยกไม่ได้ว่าเสียงมาจากใคร และการถูกชี้ต่อหน้าห้องจากตัวเลขที่ไม่แม่นยำจะทำให้นักเรียนรู้สึกไม่ยุติธรรม",
    ],
  },
  {
    heading: "ตำแหน่งวางเครื่องและเรื่องไมโครโฟน",
    paragraphs: [
      "วางคอมพิวเตอร์หรือแท็บเล็ตไว้กลางห้องหรือหน้าห้องที่หันเข้าหานักเรียน ไม่ควรวางชิดลำโพงหรือพัดลม เพราะไมค์จะรับเสียงเครื่องเหล่านั้นมากกว่าเสียงนักเรียน ถ้าใช้คอมพิวเตอร์ที่ต่อโปรเจกเตอร์อยู่ไกลจากนักเรียน ให้เพิ่มความไวไมโครโฟนแทนการย้ายเครื่อง",
      "เบราว์เซอร์จะขออนุญาตใช้ไมโครโฟนเมื่อกด “เริ่มวัดเสียง” ครั้งแรก ถ้ากดปฏิเสธไปแล้ว ให้คลิกไอคอนข้างช่องที่อยู่เว็บเพื่อเปิดสิทธิ์ไมโครโฟนให้เว็บนี้ แล้วลองใหม่ เสียงทั้งหมดประมวลผลในเครื่องของคุณเท่านั้น ไม่มีการอัดเสียงหรือส่งเสียงออกไปที่ใด",
    ],
  },
];

export default function NoiseMeterPage() {
  return (
    <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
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
          <span
            className="font-semibold text-ink-secondary"
            aria-current="page"
          >
            วัดเสียงในห้อง
          </span>
        </div>
      </nav>

      {/* Header */}
      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          เครื่องวัดเสียงในห้องเรียน
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          <span className="md:hidden">
            เสียงจะถูกวัดในเครื่องนี้เท่านั้น ไม่มีการอัดหรือส่งเสียงออกไปไหน
          </span>
          <span className="hidden md:inline">
            ระดับเสียงถูกประมวลผลในเครื่องนี้เท่านั้น
            ไม่มีการอัดเสียงหรือส่งข้อมูลออกไปไหน เหมาะกับกิจกรรมกลุ่ม
            เวลาทำงานเงียบ และช่วงสอบย่อย
          </span>
        </p>
      </div>

      {/* Noise meter app */}
      <div className="px-4 pb-8 md:px-8 md:pb-10">
        <NoiseMeterApp />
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
                <div className="mb-0.5 text-sm font-bold md:text-base">
                  {s.name}
                </div>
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
        <h2 className="m-0 mb-3 text-lg md:mb-4 md:text-2xl">
          ใช้ทำอะไรได้บ้าง
        </h2>
        <div className="mt-3 flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3.5">
          {USE_CASES.map((u) => (
            <div
              key={u.head}
              className="rounded-2xl border border-border bg-surface-card p-3.5 md:p-4"
            >
              <div className="mb-1.5 flex items-center gap-2.5">
                <span className="text-lg md:text-[19px]">{u.icon}</span>
                <span className="text-sm font-bold md:text-[15.5px]">
                  {u.head}
                </span>
              </div>
              <div className="text-[13px] leading-[1.7] text-ink-secondary md:text-sm md:leading-[1.75]">
                {u.body}
              </div>
            </div>
          ))}
        </div>
      </div>

      <ToolGuide
        title="คู่มือตั้งค่าเครื่องวัดเสียงให้เข้ากับห้องเรียน"
        intro="เครื่องวัดเสียงจะช่วยได้จริงเมื่อตั้งค่าให้ตรงกับห้องและกิจกรรม คู่มือนี้อธิบายว่าตัวเลขบนจอหมายถึงอะไร ควรตั้งค่าแต่ละตัวอย่างไร และใช้สถิติอย่างไรไม่ให้กลายเป็นการลงโทษ"
        sections={GUIDE}
        readMore={{
          label: "อ่านต่อ: เครื่องวัดเสียงในห้องเรียน ช่วยคุมความดังได้จริงอย่างไร",
          href: "/blog/noise-meter",
        }}
      />

      {/* FAQ */}
      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:mb-4 md:text-2xl">
          คำถามที่ครูถามบ่อย
        </h2>
        <div className="flex flex-col gap-2 md:max-w-[62ch] md:gap-[9px]">
          {FAQS.map((f) => (
            <div
              key={f.q}
              className="rounded-2xl border border-border bg-surface-card p-[13px] md:rounded-[15px] md:p-[15px_17px]"
            >
              <div className="mb-1 text-[13.5px] font-semibold leading-snug md:text-[15px]">
                {f.q}
              </div>
              <p className="m-0 text-[13px] leading-relaxed text-ink-secondary md:text-sm md:leading-[1.75]">
                {f.a}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Related */}
      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:mb-4 md:text-2xl">
          เครื่องมือและบทความที่เกี่ยวข้อง
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/blog/noise-meter"
            className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70"
          >
            📖 รู้จักเครื่องวัดเสียงในห้องเรียน
          </Link>
          <Link
            href="/timer"
            className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70"
          >
            ⏱️ จับเวลาถอยหลัง
          </Link>
          <Link
            href="/blog/wheel"
            className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70"
          >
            📖 8 ไอเดียใช้วงล้อสุ่มในห้องเรียน
          </Link>
          <Link
            href="/tools"
            className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70"
          >
            🧰 เครื่องมือทั้งหมด
          </Link>
        </div>
      </div>
    </main>
  );
}
