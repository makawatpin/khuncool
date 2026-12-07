import type { Metadata } from "next";
import Link from "@/components/SiteLink";

const EMAIL = "khuncoolhub@gmail.com";

export const metadata: Metadata = {
  title: "ติดต่อเรา | khuncool",
  description:
    "ติดต่อทีมคุณคูล (khuncool) ทางอีเมล khuncoolhub@gmail.com แจ้งปัญหาการใช้งานเครื่องมือ เสนอเครื่องมือใหม่ แจ้งข้อมูลผิดในบทความ หรือสอบถามเรื่องข้อมูลส่วนตัวและการลบบัญชี",
  alternates: {
    canonical: "https://www.khuncool.com/contact",
  },
  openGraph: {
    type: "website",
    title: "ติดต่อเรา | khuncool",
    description:
      "ช่องทางติดต่อทีมคุณคูล และวิธีแจ้งปัญหาให้เราช่วยได้เร็วขึ้น",
    url: "https://www.khuncool.com/contact",
    locale: "th_TH",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  name: "ติดต่อเรา",
  url: "https://www.khuncool.com/contact",
  inLanguage: "th",
  mainEntity: {
    "@type": "Organization",
    name: "khuncool",
    url: "https://www.khuncool.com/",
    email: EMAIL,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: EMAIL,
      availableLanguage: ["th"],
    },
  },
};

/* Each topic says what to put in the email, so one message is enough to act
   on and nobody has to write back asking which device or which page. */
const TOPICS: {
  icon: string;
  head: string;
  body: string;
  include?: string[];
  subject: string;
  extra?: { label: string; href: string };
}[] = [
  {
    icon: "🛠️",
    head: "เครื่องมือใช้งานไม่ได้หรือทำงานผิด",
    body: "เช่น วงล้อไม่หมุน เสียงไม่ดัง รายชื่อหาย หรือพิมพ์เอกสารแล้วหน้าเพี้ยน",
    include: [
      "ชื่อเครื่องมือหรือลิงก์หน้าที่มีปัญหา",
      "อุปกรณ์และเบราว์เซอร์ที่ใช้ เช่น iPad กับ Safari หรือคอมพิวเตอร์กับ Chrome",
      "สิ่งที่ทำก่อนเกิดปัญหา และสิ่งที่เห็นบนจอ",
      "ภาพหน้าจอ ถ้ามี จะช่วยให้หาสาเหตุได้เร็วที่สุด",
    ],
    subject: "แจ้งปัญหาการใช้งาน",
  },
  {
    icon: "💡",
    head: "อยากให้ทำเครื่องมือหรือสื่อเพิ่ม",
    body: "เครื่องมือหลายตัวบนเว็บเกิดจากงานที่ครูทำซ้ำทุกวัน ถ้ามีงานแบบนั้นที่อยากให้ช่วย เล่าให้เราฟังได้",
    include: [
      "งานที่ทำอยู่ตอนนี้ และทำบ่อยแค่ไหน",
      "ตอนนี้ทำด้วยวิธีไหน เช่น สมุด Excel หรือแอปอื่น",
      "ระดับชั้นหรือวิชาที่สอน",
    ],
    subject: "เสนอเครื่องมือใหม่",
  },
  {
    icon: "📝",
    head: "พบข้อมูลผิดในบทความหรือสื่อการสอน",
    body: "เช่น คำสะกดผิดในเกมภาษาอังกฤษ คำตอบในสื่อคณิตศาสตร์ไม่ถูก หรือข้อมูลในบทความล้าสมัย",
    include: [
      "ลิงก์หน้าที่พบ",
      "ข้อความที่ผิด และข้อมูลที่ถูกต้อง",
      "แหล่งอ้างอิง ถ้ามี",
    ],
    subject: "แจ้งข้อมูลผิด",
  },
  {
    icon: "🔒",
    head: "ข้อมูลส่วนตัวและบัญชีผู้ใช้",
    body: "ผู้ใช้ที่ล็อกอินลบบัญชีพร้อมข้อมูลทั้งหมดได้เองจากหน้า “บัญชีของฉัน” ถ้าลบเองไม่ได้ หรือมีคำถามเรื่องการเก็บข้อมูล ติดต่อเราได้ โปรดส่งจากอีเมลเดียวกับที่ใช้สมัคร",
    subject: "เรื่องข้อมูลส่วนตัว",
    extra: { label: "อ่านนโยบายความเป็นส่วนตัว", href: "/privacy" },
  },
  {
    icon: "🤝",
    head: "โรงเรียน หน่วยงาน หรือความร่วมมือ",
    body: "โรงเรียนหรือเขตพื้นที่ที่อยากนำเครื่องมือไปใช้ทั้งโรงเรียน ผู้ที่อยากร่วมทำสื่อการสอน หรือเรื่องอื่น ๆ บอกรายละเอียดคร่าว ๆ และช่องทางที่สะดวกให้เราติดต่อกลับ",
    subject: "ติดต่อความร่วมมือ",
  },
];

const mailto = (subject: string) =>
  `mailto:${EMAIL}?subject=${encodeURIComponent(`[khuncool] ${subject}`)}`;

export default function ContactPage() {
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
          <span
            className="font-semibold text-ink-secondary"
            aria-current="page"
          >
            ติดต่อเรา
          </span>
        </div>
      </nav>

      {/* Header */}
      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          ติดต่อทีมคุณคูล
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          ทุกข้อความส่งตรงถึงทีมงาน คำแนะนำจากครูที่ใช้งานจริงคือสิ่งที่ทำให้เครื่องมือบนเว็บนี้ดีขึ้น
        </p>
      </div>

      {/* Email */}
      <div className="px-4 pb-6 md:px-8 md:pb-9">
        <div className="max-w-[62ch] rounded-2xl border border-border bg-surface-light p-4 md:p-5">
          <div className="mb-1 text-[12.5px] font-semibold text-ink-faint md:text-[13px]">
            อีเมล
          </div>
          <a
            href={mailto("ติดต่อทีมงาน")}
            className="text-lg font-bold text-primary underline md:text-xl"
          >
            {EMAIL}
          </a>
          <p className="m-0 mt-2 text-[13px] leading-[1.7] text-ink-secondary md:text-sm">
            เป็นช่องทางหลักสำหรับทุกเรื่อง ถ้าแค่อยากฝากกำลังใจหรือบอกสั้น ๆ
            ว่าอยากได้เครื่องมืออะไรเพิ่ม ฝากข้อความได้ที่{" "}
            <Link href="/support" className="font-semibold text-primary underline">
              เลี้ยงกาแฟคุณคูล
            </Link>{" "}
            ข้อความที่นั่นอาจแสดงบนหน้าเว็บหลังทีมงานอนุมัติ
            เรื่องส่วนตัวหรือเรื่องบัญชีจึงควรส่งทางอีเมล
          </p>
        </div>
      </div>

      {/* Topics */}
      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-1.5 text-lg md:mb-2 md:text-2xl">
          แจ้งเรื่องแบบไหน ควรบอกอะไรบ้าง
        </h2>
        <p className="m-0 mb-4 max-w-[62ch] text-[13.5px] leading-[1.7] text-ink-secondary md:text-[14.5px]">
          กดหัวข้อที่ตรงกับเรื่องของคุณ แอปอีเมลจะเปิดพร้อมหัวเรื่องให้
          ใส่รายละเอียดตามรายการด้านล่าง เราจะช่วยได้โดยไม่ต้องถามกลับหลายรอบ
        </p>
        <div className="flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3.5">
          {TOPICS.map((t) => (
            <div
              key={t.head}
              className="rounded-2xl border border-border bg-surface-card p-3.5 md:p-4"
            >
              <div className="mb-1.5 flex items-center gap-2.5">
                <span className="text-lg md:text-[19px]">{t.icon}</span>
                <h3 className="m-0 text-sm font-bold md:text-[15.5px]">{t.head}</h3>
              </div>
              <p className="m-0 mb-2 text-[13px] leading-[1.7] text-ink-secondary md:text-sm md:leading-[1.75]">
                {t.body}
              </p>
              {t.include && (
                <ul className="m-0 mb-2.5 flex list-disc flex-col gap-1 pl-5 text-[13px] leading-[1.65] text-ink-secondary md:text-sm">
                  {t.include.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <a
                  href={mailto(t.subject)}
                  className="text-[13px] font-semibold text-primary underline md:text-sm"
                >
                  ส่งอีเมลเรื่องนี้
                </a>
                {t.extra && (
                  <Link
                    href={t.extra.href}
                    className="text-[13px] font-semibold text-primary underline md:text-sm"
                  >
                    {t.extra.label}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Before writing */}
      <div className="border-t border-border bg-surface-light px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:mb-4 md:text-2xl">
          ลองดูก่อนส่ง อาจได้คำตอบเร็วกว่า
        </h2>
        <ul className="m-0 flex max-w-[62ch] list-disc flex-col gap-1.5 pl-5 text-[13.5px] leading-[1.7] text-ink-secondary md:text-[14.5px]">
          <li>
            รายชื่อหายหลังเปลี่ยนเครื่องหรือล้างข้อมูลเว็บ:
            ถ้าไม่ได้ล็อกอิน รายชื่อเก็บไว้ในเบราว์เซอร์เครื่องเดิมเท่านั้น
            ล็อกอินไว้ครั้งหน้ารายชื่อจะตามไปทุกเครื่อง
          </li>
          <li>
            เครื่องวัดเสียงไม่ขยับ: ตรวจว่าได้กดอนุญาตให้เบราว์เซอร์ใช้ไมโครโฟนแล้ว
          </li>
          <li>
            ไม่มีเสียงตอนหมุนวงล้อหรือหมดเวลา:
            ตรวจไอคอนลำโพงบนเครื่องมือ และเสียงของเครื่องหรือลำโพงห้องเรียน
          </li>
          <li>
            วิธีใช้แต่ละเครื่องมืออยู่ท้ายหน้าเครื่องมือนั้น
            และในหมวด{" "}
            <Link href="/articles" className="font-semibold text-primary underline">
              บทความครู
            </Link>
          </li>
        </ul>
        <p className="m-0 mt-4 max-w-[62ch] text-[13.5px] leading-[1.7] text-ink-secondary md:text-[14.5px]">
          อยากรู้จักทีมงานและที่มาของเว็บ อ่านได้ที่{" "}
          <Link href="/about" className="font-semibold text-primary underline">
            เกี่ยวกับเรา
          </Link>
        </p>
      </div>
    </main>
  );
}
