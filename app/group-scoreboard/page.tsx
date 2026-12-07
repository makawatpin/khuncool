import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import ToolGuide, { type ToolGuideSection } from "@/components/ToolGuide";
import ScoreboardApp from "./ScoreboardApp";

export const metadata: Metadata = {
  title: "กระดานคะแนนกลุ่ม ออนไลน์ ใช้ฟรี ไม่ต้องติดตั้ง | khuncool",
  description:
    "กระดานคะแนนกลุ่มสำหรับห้องเรียน เพิ่ม-ลดคะแนนแต่ละกลุ่มแบบเรียลไทม์ ใช้ฟรีบนเว็บ ไม่ต้องติดตั้ง เหมาะกับกิจกรรมแข่งขันในชั้นเรียน",
  keywords: [
    "กระดานคะแนน",
    "คะแนนกลุ่ม",
    "scoreboard",
    "กระดานคะแนนห้องเรียน",
    "คะแนนทีม",
    "สื่อการสอน",
    "เครื่องมือครู",
  ],
  alternates: {
    canonical: "https://www.khuncool.com/group-scoreboard",
  },
  openGraph: {
    type: "website",
    title: "กระดานคะแนนกลุ่ม ออนไลน์ ใช้ฟรี ไม่ต้องติดตั้ง | khuncool",
    description:
      "กระดานคะแนนกลุ่มสำหรับห้องเรียน เพิ่ม-ลดคะแนนแต่ละกลุ่มแบบเรียลไทม์ ใช้ฟรีบนเว็บ ไม่ต้องติดตั้ง เหมาะกับกิจกรรมแข่งขันในชั้นเรียน",
    url: "https://www.khuncool.com/group-scoreboard",
    locale: "th_TH",
  },
  twitter: {
    card: "summary_large_image",
  },
};

const HOWTO_STEPS = [
  {
    name: "ใส่ชื่อกลุ่มหรือทีม",
    text: "พิมพ์ชื่อกลุ่มหรือทีมที่ต้องการให้คะแนน ระบบจะสร้างช่องคะแนนให้แต่ละกลุ่มทันที",
  },
  {
    name: "กดเพิ่มหรือลดคะแนน",
    text: "กดปุ่มบวกหรือลบเพื่อปรับคะแนนของแต่ละกลุ่มระหว่างทำกิจกรรม คะแนนจะอัปเดตทันที",
  },
  {
    name: "ฉายขึ้นจอหน้าห้อง",
    text: "ฉายหน้าจอขึ้นโปรเจกเตอร์หรือทีวี ให้นักเรียนเห็นอันดับคะแนนของแต่ละกลุ่มแบบเรียลไทม์",
  },
  {
    name: "รีเซ็ตคะแนนสำหรับกิจกรรมใหม่",
    text: "กดรีเซ็ตเพื่อเริ่มนับคะแนนใหม่สำหรับกิจกรรมครั้งถัดไปโดยไม่ต้องพิมพ์ชื่อกลุ่มซ้ำ",
  },
];

const FAQS = [
  {
    q: "กระดานคะแนนกลุ่มนี้ใช้ฟรีไหม",
    a: "ใช้ฟรีทั้งหมด ไม่ต้องสมัครสมาชิกและไม่ต้องติดตั้งโปรแกรม เปิดผ่านเบราว์เซอร์ได้ทันที",
  },
  {
    q: "เพิ่มได้กี่กลุ่ม",
    a: "เพิ่มได้ไม่จำกัดจำนวนกลุ่ม เหมาะกับห้องเรียนที่แบ่งได้หลายทีม",
  },
  {
    q: "คะแนนที่บันทึกไว้จะหายไหมถ้าปิดหน้าเว็บ",
    a: "ไม่หาย ระบบบันทึกชื่อกลุ่มและคะแนนไว้ในเบราว์เซอร์ของเครื่องให้อัตโนมัติ เปิดหน้านี้ใหม่ครั้งหน้าก็ยังเห็นข้อมูลเดิม",
  },
  {
    q: "ลดคะแนนติดลบได้ไหม",
    a: "ได้ คะแนนสามารถติดลบได้หากกดลดคะแนนมากกว่าคะแนนที่มีอยู่",
  },
  {
    q: "ใช้บนมือถือหรือแท็บเล็ตได้ไหม",
    a: "ได้ รองรับทั้งคอมพิวเตอร์ แท็บเล็ต และมือถือ เหมาะกับการฉายขึ้นจอโปรเจกเตอร์ในห้องเรียน",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "กระดานคะแนนกลุ่ม Khuncool",
      url: "https://www.khuncool.com/group-scoreboard",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "th",
      description:
        "กระดานคะแนนกลุ่มสำหรับห้องเรียนออนไลน์ ใช้ฟรี ไม่ต้องติดตั้ง",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "THB",
      },
    },
    {
      "@type": "HowTo",
      name: "วิธีใช้กระดานคะแนนกลุ่ม Khuncool",
      description:
        "ขั้นตอนการใช้กระดานคะแนนกลุ่มออนไลน์ ตั้งแต่ใส่ชื่อกลุ่มจนถึงให้คะแนน",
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
    icon: "🏆",
    head: "กิจกรรมแข่งขันในชั้นเรียน",
    body: "ให้คะแนนแต่ละกลุ่มระหว่างทำกิจกรรมแข่งขัน เห็นอันดับได้ทันทีแบบเรียลไทม์",
  },
  {
    icon: "🎯",
    head: "เกมตอบคำถามเป็นทีม",
    body: "ใช้บันทึกคะแนนทีมในเกมตอบคำถามหรือควิซ กระตุ้นให้นักเรียนแข่งขันกันตอบ",
  },
  {
    icon: "⭐",
    head: "ให้คะแนนความประพฤติหรือความร่วมมือ",
    body: "ใช้เพิ่มคะแนนให้กลุ่มที่ตั้งใจเรียนหรือช่วยเหลือเพื่อนดี สร้างแรงจูงใจในห้องเรียน",
  },
  {
    icon: "📺",
    head: "ฉายขึ้นจอตลอดคาบเรียน",
    body: "ฉายกระดานคะแนนขึ้นจอหน้าห้องให้ทุกกลุ่มเห็นอันดับของตัวเองตลอดกิจกรรม",
  },
];

/* How the board itself behaves. Why and how much to award lives in
   /blog/classroom-group-points, so this stays on the tool. */
const GUIDE: ToolGuideSection[] = [
  {
    heading: "เลือกแต้มต่อครั้งก่อนเริ่มกิจกรรม",
    paragraphs: [
      "ปุ่ม “แต้มต่อครั้ง” มีให้เลือก +1 +2 และ +5 ค่าที่เลือกใช้กับทุกทีมพร้อมกัน ทั้งปุ่มบวกและปุ่มลบ ถ้าเลือก +5 กดลบหนึ่งครั้งก็จะหักห้าแต้ม",
      "กิจกรรมที่ให้คะแนนบ่อย เช่น ตอบคำถามเร็วทีละข้อ ใช้ +1 จะดีที่สุด ตัวเลขขยับช้าแต่สม่ำเสมอ ส่วนกิจกรรมที่ให้คะแนนไม่กี่ครั้ง เช่น นำเสนองานกลุ่มละครั้ง ใช้ +5 จะได้เห็นความต่างชัดขึ้น เปลี่ยนค่ากลางเกมได้ คะแนนเดิมไม่หาย",
    ],
    figure: {
      src: "/assets/guides/scoreboard-live.webp",
      width: 1248,
      height: 543,
      alt: "กระดานคะแนนกลุ่มสี่ทีม ทีมช้าง 15 ทีมเสือ 25 ทีมนกฮูก 10 ทีมโลมา 20 ทีมเสือมีกรอบสีเขียวและเหรียญอันดับหนึ่ง แถบล่างบอกผู้นำตอนนี้ ทีมเสือ 25 แต้ม",
      caption: "ทีมที่นำอยู่จะมีกรอบสีและเหรียญทอง ตัวเลขเล็กบนมุมการ์ดคืออันดับ แถบล่างสรุปว่าใครนำและนำด้วยกี่แต้ม",
    },
  },
  {
    heading: "อ่านอันดับ คะแนนเสมอ และคะแนนติดลบ",
    paragraphs: [
      "การ์ดแต่ละทีมเรียงตามลำดับที่สร้าง ไม่สลับที่เมื่อคะแนนเปลี่ยน นักเรียนจึงหาทีมตัวเองเจอเสมอ อันดับดูได้จากตัวเลขบนมุมการ์ด ถ้ามีหลายทีมคะแนนเท่ากันที่อันดับหนึ่ง แถบผู้นำจะขึ้นว่า “เสมอกัน” พร้อมจำนวนทีม",
      "คะแนนลดจนติดลบได้ ครูหลายคนเลือกไม่หักคะแนนเลยและใช้แค่การบวก เพราะทีมที่ติดลบมักหมดกำลังใจเร็ว ถ้าต้องหักจริง ให้ตกลงกติกาก่อนเริ่มว่าเรื่องไหนหักเท่าไร",
    ],
  },
  {
    heading: "ตั้งทีมให้ตรงกับกลุ่มในห้อง",
    paragraphs: [
      "กระดานเริ่มต้นด้วยสี่กลุ่ม คลิกที่ชื่อกลุ่มเพื่อพิมพ์ชื่อใหม่ได้เลย กด “+ เพิ่มทีม” เพื่อเพิ่ม และกด ✕ บนการ์ดเพื่อลบทีมนั้น ช่องด้านบนใช้ตั้งชื่อกิจกรรม เช่น “แข่งตอบคำถามบทที่ 3” ให้นักเรียนรู้ว่ากำลังแข่งเรื่องอะไร",
      "ถ้ายังไม่ได้แบ่งกลุ่ม ให้ใช้เครื่องมือสุ่มแบ่งกลุ่มก่อน แล้วค่อยพิมพ์ชื่อกลุ่มที่ได้ลงกระดาน ส่วนปุ่ม “ดึงรายชื่อจากห้องเรียน” จะเอารายชื่อนักเรียนจากห้องที่บันทึกไว้มาเป็นทีมละคน ได้สูงสุด 12 คนแรก เหมาะกับการแข่งรายบุคคลในกลุ่มเล็ก ไม่ใช่ห้องเต็ม",
    ],
  },
  {
    heading: "คะแนนเก็บไว้ที่ไหน และล้างเมื่อไร",
    paragraphs: [
      "ชื่อกิจกรรม ชื่อทีม และคะแนนจะบันทึกไว้ในเบราว์เซอร์ของเครื่องนั้นทุกครั้งที่เปลี่ยน ปิดหน้าแล้วเปิดใหม่ก็ยังอยู่ จึงใช้สะสมคะแนนต่อเนื่องหลายคาบได้ แต่ถ้าเปิดจากคอมพิวเตอร์อีกเครื่อง คะแนนจะไม่ตามไปด้วย",
      "ปุ่ม “ล้างคะแนนทั้งหมด” จะตั้งทุกทีมกลับเป็นศูนย์ แต่ชื่อทีมยังอยู่ ถ้าสะสมคะแนนทั้งสัปดาห์ ควรจดคะแนนของแต่ละวันไว้ก่อนล้าง และถ้าใช้คอมพิวเตอร์ห้องเรียนร่วมกับครูคนอื่น ให้ตั้งชื่อกิจกรรมไว้ชัด ๆ จะได้รู้ว่าคะแนนบนจอเป็นของห้องไหน",
    ],
  },
  {
    heading: "ใช้คู่กับเครื่องมืออื่นในคาบเดียวกัน",
    paragraphs: [
      "กระดานคะแนนทำหน้าที่จดแต้ม ส่วนกิจกรรมมาจากเครื่องมืออื่น เช่น สุ่มคำถามหน้าชั้นเพื่อเลือกข้อที่จะถาม จับเวลาเพื่อกำหนดเวลาคิด หรือกระดานป้ายปริศนาที่ให้แต่ละทีมเปิดป้ายลุ้นแต้ม เปิดแต่ละเครื่องมือไว้คนละแท็บแล้วสลับกันฉายได้ คะแนนบนกระดานไม่หายระหว่างสลับ",
    ],
  },
];

export default function GroupScoreboardPage() {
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
            กระดานคะแนนกลุ่ม
          </span>
        </div>
      </nav>

      {/* Header */}
      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          กระดานคะแนนกลุ่ม
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          <span className="md:hidden">
            เพิ่ม-ลดคะแนนแต่ละทีมแบบเรียลไทม์ ใช้ฟรี ไม่ต้องติดตั้ง
          </span>
          <span className="hidden md:inline">
            ให้คะแนนกลุ่มระหว่างเรียน เห็นอันดับทันที ฉายขึ้นจอหน้าห้องได้
            เหมาะกับกิจกรรมแข่งขันในชั้นเรียน
          </span>
        </p>
      </div>

      {/* Scoreboard app */}
      <div className="px-4 pb-8 md:px-8 md:pb-10">
        <ScoreboardApp />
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
        title="คู่มือใช้กระดานคะแนนกลุ่มให้ห้องเรียนลื่นไหล"
        intro="กระดานคะแนนใช้ง่าย แต่การตั้งค่าเล็ก ๆ ก่อนเริ่มทำให้กิจกรรมแข่งขันเดินได้เร็วและยุติธรรมขึ้น คู่มือนี้อธิบายการเลือกแต้ม การอ่านอันดับ การตั้งทีม และการเก็บคะแนนข้ามคาบ"
        sections={GUIDE}
        readMore={{
          label: "อ่านต่อ: ระบบคะแนนกลุ่มในห้องเรียน ให้คะแนนอย่างไรไม่ให้เด็กเสียกำลังใจ",
          href: "/blog/classroom-group-points",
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
            href="/blog/classroom-group-points"
            className="rounded-pill border border-[#C6C9FB] bg-[#F7F7FE] px-3.5 py-2 text-[13px] font-semibold text-primary no-underline hover:opacity-70"
          >
            📖 วิธีให้คะแนนกลุ่มโดยไม่ทำให้เด็กเสียกำลังใจ
          </Link>
          <Link
            href="/group-maker"
            className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70"
          >
            👥 จัดกลุ่มนักเรียน
          </Link>
          <Link
            href="/timer"
            className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline hover:opacity-70"
          >
            ⏱️ จับเวลาถอยหลัง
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
