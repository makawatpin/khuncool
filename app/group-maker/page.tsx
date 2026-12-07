import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import ToolGuide, { type ToolGuideSection } from "@/components/ToolGuide";
import GroupsApp from "./GroupsApp";

export const metadata: Metadata = {
  title: "สุ่มแบ่งกลุ่มนักเรียน ออนไลน์ ใช้ฟรี ไม่ต้องติดตั้ง | khuncool",
  description:
    "สุ่มแบ่งกลุ่มนักเรียนตามจำนวนที่ต้องการ ใส่รายชื่อแล้วแบ่งกลุ่มได้ทันทีบนเว็บ ใช้ฟรี ไม่ต้องสมัครสมาชิก",
  keywords: [
    "สุ่มแบ่งกลุ่ม",
    "แบ่งกลุ่มนักเรียน",
    "จับกลุ่มออนไลน์",
    "group maker",
    "สุ่มกลุ่ม",
    "สื่อการสอน",
    "เครื่องมือครู",
  ],
  alternates: {
    canonical: "https://www.khuncool.com/group-maker",
  },
  openGraph: {
    type: "website",
    title: "สุ่มแบ่งกลุ่มนักเรียน ออนไลน์ ใช้ฟรี ไม่ต้องติดตั้ง | khuncool",
    description:
      "สุ่มแบ่งกลุ่มนักเรียนตามจำนวนที่ต้องการ ใส่รายชื่อแล้วแบ่งกลุ่มได้ทันทีบนเว็บ ใช้ฟรี ไม่ต้องสมัครสมาชิก",
    url: "https://www.khuncool.com/group-maker",
    locale: "th_TH",
  },
  twitter: {
    card: "summary_large_image",
  },
};

const HOWTO_STEPS = [
  {
    name: "พิมพ์หรือวางรายชื่อนักเรียน",
    text: "พิมพ์ชื่อทีละคนแล้วกด Enter หรือวางรายชื่อทั้งห้องจาก Excel หรือ Google Sheets มาทีเดียว",
  },
  {
    name: "เลือกวิธีแบ่งกลุ่ม",
    text: "กำหนดได้ว่าจะแบ่งตามจำนวนกลุ่มที่ต้องการ หรือกำหนดจำนวนคนต่อกลุ่มแทน",
  },
  {
    name: "กดสุ่มแบ่งกลุ่ม",
    text: "ระบบจะสุ่มจัดรายชื่อทั้งหมดลงในแต่ละกลุ่มให้ทันทีอย่างเป็นธรรม",
  },
  {
    name: "สุ่มใหม่ได้ไม่จำกัด",
    text: "ไม่พอใจผลลัพธ์ก็กดสุ่มใหม่ได้ทันทีโดยไม่ต้องพิมพ์รายชื่อซ้ำ",
  },
];

const FAQS = [
  {
    q: "เครื่องมือสุ่มแบ่งกลุ่มนี้ใช้ฟรีไหม",
    a: "ใช้ฟรีทั้งหมด ไม่ต้องสมัครสมาชิกและไม่ต้องติดตั้งโปรแกรม เปิดผ่านเบราว์เซอร์ได้ทันที",
  },
  {
    q: "แบ่งกลุ่มตามจำนวนกลุ่มหรือจำนวนคนต่อกลุ่มได้ไหม",
    a: "ได้ทั้งสองแบบ เลือกได้ว่าจะกำหนดจำนวนกลุ่มทั้งหมด หรือกำหนดจำนวนคนในแต่ละกลุ่มแทน",
  },
  {
    q: "ถ้าจำนวนคนหารกลุ่มไม่ลงตัวจะเป็นยังไง",
    a: "ระบบจะกระจายคนที่เหลือให้แต่ละกลุ่มใกล้เคียงกันมากที่สุด ไม่มีกลุ่มไหนได้คนเยอะหรือน้อยเกินไป",
  },
  {
    q: "ใส่รายชื่อนักเรียนได้กี่คน",
    a: "ใส่ได้ทั้งห้อง สามารถวางรายชื่อทีละหลายบรรทัดจาก Excel หรือ Google Sheets ได้ในครั้งเดียว",
  },
  {
    q: "รายชื่อที่พิมพ์ไว้จะหายไหมถ้าปิดหน้าเว็บ",
    a: "ไม่หาย ระบบบันทึกรายชื่อไว้ในเบราว์เซอร์ของเครื่องให้อัตโนมัติ เปิดหน้านี้ใหม่ครั้งหน้าก็ยังเห็นรายชื่อเดิม",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "สุ่มแบ่งกลุ่มนักเรียน Khuncool",
      url: "https://www.khuncool.com/group-maker",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "th",
      description:
        "เครื่องมือสุ่มแบ่งกลุ่มนักเรียนออนไลน์ ใช้ฟรี ไม่ต้องติดตั้ง",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "THB",
      },
    },
    {
      "@type": "HowTo",
      name: "วิธีใช้เครื่องมือสุ่มแบ่งกลุ่มนักเรียน Khuncool",
      description:
        "ขั้นตอนการสุ่มแบ่งกลุ่มนักเรียนออนไลน์ ตั้งแต่ใส่รายชื่อจนถึงได้ผลลัพธ์",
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
    icon: "🧩",
    head: "แบ่งกลุ่มทำกิจกรรมในห้องเรียน",
    body: "สุ่มแบ่งกลุ่มให้เป็นธรรม ลดปัญหาการรวมกลุ่มกับเพื่อนสนิทเดิม ๆ",
  },
  {
    icon: "🔬",
    head: "แบ่งกลุ่มทำแล็บหรือโปรเจกต์",
    body: "กำหนดจำนวนคนต่อกลุ่มให้เหมาะกับอุปกรณ์หรือขนาดงานที่มี",
  },
  {
    icon: "🏅",
    head: "แบ่งทีมสำหรับกิจกรรมแข่งขัน",
    body: "สุ่มแบ่งทีมอย่างรวดเร็วสำหรับเกมหรือกิจกรรมกีฬาสีในห้องเรียน",
  },
  {
    icon: "🤝",
    head: "ใช้ในกิจกรรมทีมงานหรือเวิร์กชอป",
    body: "นอกเหนือจากห้องเรียน ยังใช้แบ่งกลุ่มระดมสมองหรือแบ่งทีมในที่ทำงานได้เช่นกัน",
  },
];

/* How to group well with this tool. The step-by-step how-to above and the
   /blog/group-maker article cover the basics, so this stays on decisions:
   group size, when to reshuffle, roles, and the tool's limits. */
const GUIDE: ToolGuideSection[] = [
  {
    heading: "เลือกขนาดกลุ่มจากงาน ไม่ใช่จากจำนวนโต๊ะ",
    paragraphs: [
      "ขนาดกลุ่มที่เหมาะขึ้นกับว่างานต้องการให้ทุกคนทำอะไร งานที่ต้องคุยกันเร็ว ๆ เช่น เปรียบเทียบคำตอบหรือทบทวนศัพท์ คู่หรือกลุ่มละ 3 คนได้ผลดีที่สุด เพราะไม่มีใครหลบอยู่หลังเพื่อนได้ งานที่มีหลายหน้าที่ เช่น ทำโปสเตอร์ การทดลอง หรือโครงงาน กลุ่มละ 4–5 คนพอดีกับจำนวนบทบาท",
      "กลุ่มที่ใหญ่กว่า 6 คนมักแตกเป็นกลุ่มย่อยเองโดยไม่ตั้งใจ และมีสมาชิก 1–2 คนที่แทบไม่ได้ทำอะไร ถ้าอุปกรณ์มีจำกัดจนต้องจัดกลุ่มใหญ่ ให้แบ่งหน้าที่ในกลุ่มให้ชัด แทนที่จะปล่อยให้กลุ่มจัดการกันเอง",
    ],
  },
  {
    heading: "“จำนวนกลุ่ม” กับ “คน / กลุ่ม” ต่างกันอย่างไร",
    paragraphs: [
      "เครื่องมือมีสองโหมด เลือกให้ตรงกับสิ่งที่ล็อกไว้ในคาบนั้น ถ้าสิ่งที่ล็อกคือจำนวนชุดอุปกรณ์หรือจำนวนโต๊ะ เช่น มีชุดทดลอง 6 ชุด ให้ใช้โหมด “จำนวนกลุ่ม” แล้วตั้งเป็น 6 ถ้าสิ่งที่ล็อกคือขนาดงาน เช่น บทละครที่มี 4 ตัวละคร ให้ใช้โหมด “คน / กลุ่ม” แล้วตั้งเป็น 4",
      "ใต้ตัวเลขมีบรรทัดสรุปให้ดูก่อนกดสุ่ม เช่น “12 คน → 3 กลุ่ม (~4 คน/กลุ่ม)” ถ้าจำนวนคนหารไม่ลงตัว ระบบจะกระจายคนที่เหลือให้กลุ่มต่าง ๆ จนแต่ละกลุ่มมีจำนวนคนต่างกันไม่เกินหนึ่งคน",
    ],
    figure: {
      src: "/assets/guides/group-maker-result.webp",
      width: 1248,
      height: 701,
      alt: "หน้าจอเครื่องมือสุ่มแบ่งกลุ่ม ตั้งเป็น 3 กลุ่ม แบ่งนักเรียน 12 คนเป็นกลุ่ม 1 ถึง 3 กลุ่มละ 4 คน",
      caption: "นักเรียน 12 คน ตั้ง 3 กลุ่ม ได้กลุ่มละ 4 คน แต่ละกลุ่มมีสีของตัวเอง ฉายขึ้นจอแล้วนักเรียนหากลุ่มตัวเองเจอได้ทันที",
    },
  },
  {
    heading: "สุ่มใหม่บ่อยแค่ไหนดี",
    paragraphs: [
      "การสุ่มกลุ่มใหม่ทุกคาบดูยุติธรรม แต่กลุ่มจะไม่มีเวลาสร้างวิธีทำงานร่วมกัน ทุกคาบต้องเริ่มทำความรู้จักใหม่ ครูหลายคนใช้กลุ่มเดิมตลอดหนึ่งหน่วยการเรียนรู้หรือ 2–3 สัปดาห์ แล้วจึงสุ่มใหม่ตอนขึ้นหน่วยถัดไป วิธีนี้ทำให้นักเรียนได้ทำงานกับเพื่อนหลายคนตลอดเทอม และกลุ่มก็มีเวลาพอจะทำงานได้ดีขึ้น",
      "กิจกรรมสั้นที่จบในคาบ เช่น เกมทบทวนหรือการอภิปราย 10 นาที สุ่มใหม่ได้ทุกครั้ง เพราะเป้าหมายคือให้นักเรียนได้คุยกับคนที่ไม่ค่อยได้คุยด้วย",
    ],
  },
  {
    heading: "แบ่งหน้าที่ในกลุ่มต่อทันที",
    paragraphs: [
      "กลุ่มที่ไม่มีหน้าที่ชัดเจนมักจบด้วยคนเดียวทำงานแทนทั้งกลุ่ม หลังได้ผลการแบ่งกลุ่มแล้ว ให้กำหนดบทบาทพร้อมกันทุกกลุ่ม เช่น",
    ],
    bullets: [
      "ผู้อ่านโจทย์ อ่านคำสั่งให้กลุ่มฟังและคอยเช็กว่าทำตรงโจทย์",
      "ผู้บันทึก เขียนคำตอบหรือสิ่งที่กลุ่มตกลงกัน",
      "ผู้ดูเวลา คอยบอกกลุ่มเมื่อเหลือเวลาครึ่งหนึ่ง",
      "ผู้นำเสนอ ออกมาเล่าผลงานของกลุ่ม",
    ],
  },
  {
    heading: "เตรียมรายชื่อไว้ก่อนคาบ",
    paragraphs: [
      "ถ้าบันทึกห้องไว้ใน “ห้องเรียนของฉัน” แล้ว กดปุ่ม “ห้องเรียน” เหนือรายชื่อเพื่อดึงรายชื่อห้องนั้นมาใช้ได้เลย ถ้ายังไม่ได้บันทึก ให้คัดลอกคอลัมน์ชื่อจาก Excel หรือ Google Sheets แล้วใช้ “วางหลายชื่อ” ระบบจำรายชื่อไว้ในเบราว์เซอร์ให้ใช้ได้ในคาบหน้า",
      "ก่อนกดสุ่ม ให้ลบชื่อคนที่ขาดเรียนออกชั่วคราวด้วยปุ่ม × ข้างชื่อ ไม่อย่างนั้นบางกลุ่มจะได้คนน้อยกว่าที่เห็นบนจอ",
    ],
  },
  {
    heading: "ข้อจำกัดที่ครูควรรู้",
    paragraphs: [
      "การสุ่มไม่รู้ว่านักเรียนคนไหนทำงานด้วยกันไม่ได้ หรือคนไหนต้องการเพื่อนช่วยเป็นพิเศษ ถ้าผลที่ได้มีคู่ที่ครูรู้ว่าจะมีปัญหา กดสุ่มใหม่ได้ทันทีโดยไม่ต้องพิมพ์รายชื่อซ้ำ แต่ถ้าต้องจัดกลุ่มแบบคละความสามารถหรือแยกคู่ที่มีปัญหาเป็นประจำ ครูควรจัดกลุ่มเองสำหรับกิจกรรมนั้น และใช้การสุ่มกับกิจกรรมทั่วไป",
    ],
  },
];

export default function GroupMakerPage() {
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
            สุ่มแบ่งกลุ่ม
          </span>
        </div>
      </nav>

      {/* Header */}
      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          สุ่มแบ่งกลุ่มนักเรียน
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          <span className="md:hidden">
            ใส่รายชื่อ เลือกจำนวนกลุ่มหรือจำนวนคนต่อกลุ่ม
            แล้วกดสุ่มแบ่งกลุ่มได้ทันที
          </span>
          <span className="hidden md:inline">
            ใส่รายชื่อนักเรียนแล้วเลือกได้ว่าจะกำหนดจำนวนกลุ่มหรือจำนวนคนต่อกลุ่ม
            ระบบจะสุ่มแบ่งให้ทันที ใช้ฟรีไม่ต้องสมัครสมาชิก
          </span>
        </p>
      </div>

      {/* Groups app */}
      <div className="px-4 pb-8 md:px-8 md:pb-10">
        <GroupsApp />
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
        title="คู่มือแบ่งกลุ่มนักเรียนให้ทำงานได้จริง"
        intro="แบ่งกลุ่มให้เท่ากันเป็นแค่ครึ่งแรก อีกครึ่งคือกลุ่มต้องทำงานได้ คู่มือนี้ช่วยตัดสินใจเรื่องขนาดกลุ่ม การเลือกโหมด ความถี่ในการสุ่มใหม่ และการแบ่งหน้าที่ในกลุ่ม"
        sections={GUIDE}
        readMore={{
          label: "อ่านต่อ: วิธีแบ่งกลุ่มนักเรียนออนไลน์ให้เท่ากัน",
          href: "/blog/group-maker",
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
            href="/group-scoreboard"
            className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70"
          >
            🏆 กระดานคะแนนกลุ่ม
          </Link>
          <Link
            href="/random-name-picker"
            className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70"
          >
            🎡 วงล้อสุ่มชื่อนักเรียน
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
