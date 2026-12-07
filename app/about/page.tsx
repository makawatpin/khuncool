import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import Image from "next/image";
import { ALL_ARTICLES } from "../articles/data";
import { TOTAL_MEDIA } from "../media/catalog";
import { APPS, TOOLS } from "../tools/data";

export const metadata: Metadata = {
  title: "เกี่ยวกับเรา | khuncool",
  description:
    "รู้จักคุณคูล (khuncool) เว็บไซต์รวมเครื่องมือครูและสื่อการสอนออนไลน์ใช้ฟรี ใครทำ ทำเพื่ออะไร เราสร้างเครื่องมือและเขียนบทความอย่างไร ดูแลข้อมูลนักเรียนแบบไหน และเว็บมีรายได้จากอะไร",
  alternates: {
    canonical: "https://www.khuncool.com/about",
  },
  openGraph: {
    type: "website",
    title: "เกี่ยวกับเรา | khuncool",
    description:
      "รู้จักคุณคูล (khuncool) เว็บไซต์รวมเครื่องมือครูและสื่อการสอนออนไลน์ใช้ฟรี ใครทำ ทำเพื่ออะไร และทำงานอย่างไร",
    url: "https://www.khuncool.com/about",
    locale: "th_TH",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      name: "เกี่ยวกับเรา",
      url: "https://www.khuncool.com/about",
      inLanguage: "th",
      mainEntity: {
        "@type": "Organization",
        name: "khuncool",
        url: "https://www.khuncool.com/",
        logo: "https://www.khuncool.com/assets/khuncool-logo.webp",
        email: "khuncoolhub@gmail.com",
        founder: {
          "@type": "Person",
          name: "อาวล์",
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "khuncoolhub@gmail.com",
          url: "https://www.khuncool.com/contact",
          availableLanguage: ["th"],
        },
      },
    },
  ],
};

/* Counts come from the same data files that build the hub pages, so this
   page never advertises a number the site no longer has. */
const OFFER = [
  {
    icon: "🧰",
    count: `${TOOLS.length} เครื่องมือ`,
    head: "เครื่องมือหน้าชั้นเรียน",
    body: "วงล้อสุ่มชื่อ สุ่มแบ่งกลุ่ม จับเวลา วัดเสียง กระดานคะแนน และเกมแข่งเป็ด ใช้ช่วยจัดกิจกรรมระหว่างคาบ ฉายขึ้นจอหน้าห้องได้ทันที",
    href: "/tools",
    link: "ดูเครื่องมือทั้งหมด",
  },
  {
    icon: "📋",
    count: `${APPS.length} แอป`,
    head: "แอปช่วยงานประจำชั้น",
    body: "เช็กชื่อ บันทึกโฮมรูม ออมเงิน บันทึกการแปรงฟัน และบันทึกการดื่มนม สรุปและพิมพ์เป็นเอกสารได้ ลดงานกรอกสมุดซ้ำหลายรอบ",
    href: "/apps",
    link: "ดูแอปช่วยงานครู",
  },
  {
    icon: "🎮",
    count: `${TOTAL_MEDIA} สื่อ`,
    head: "สื่อการสอนรายวิชา",
    body: "เกมและสื่อโต้ตอบสำหรับภาษาไทย ภาษาอังกฤษ คณิตศาสตร์ วิทยาศาสตร์ สังคมศึกษา และคอมพิวเตอร์ ใช้ทบทวนหรือนำเข้าสู่บทเรียน",
    href: "/media",
    link: "ดูสื่อการสอน",
  },
  {
    icon: "📖",
    count: `${ALL_ARTICLES.length} บทความ`,
    head: "บทความสำหรับครู",
    body: "วิธีใช้เครื่องมือในห้องเรียน ไอเดียกิจกรรม แผนการสอน และเรื่องที่ครูควรรู้ เขียนให้นำไปใช้ได้จริงในบริบทโรงเรียนไทย",
    href: "/articles",
    link: "อ่านบทความครู",
  },
];

const PRINCIPLES = [
  {
    head: "ใช้ฟรี ไม่ต้องสมัคร",
    body: "เปิดใช้เครื่องมือได้ทันทีโดยไม่ต้องสร้างบัญชี การสมัครสมาชิกมีไว้ให้ครูเก็บรายชื่อและข้อมูลให้ตามไปทุกเครื่องเท่านั้น ไม่ได้ปลดล็อกฟีเจอร์ที่ซ่อนไว้",
  },
  {
    head: "นักเรียนไม่ต้องมีบัญชี",
    body: "เมื่อครูแชร์ลิงก์หรือ QR ให้นักเรียน นักเรียนเปิดเล่นได้เลย และไม่เห็นรายชื่อห้องของครู รายชื่อนักเรียนไม่ติดไปกับลิงก์ที่แชร์",
  },
  {
    head: "เก็บข้อมูลเท่าที่จำเป็น",
    body: "ถ้าไม่ได้ล็อกอิน ข้อมูลจะอยู่ในเบราว์เซอร์ของเครื่องนั้นเท่านั้น เครื่องวัดเสียงประมวลผลเสียงในเครื่องของผู้ใช้และไม่อัดเสียงเก็บไว้ ผู้ใช้ลบบัญชีพร้อมข้อมูลทั้งหมดได้เอง",
  },
  {
    head: "ออกแบบสำหรับห้องเรียนไทย",
    body: "เมนูเป็นภาษาไทยทั้งหมด ตัวอักษรใหญ่พอให้อ่านจากหลังห้อง ใช้ได้ทั้งคอมพิวเตอร์ แท็บเล็ต มือถือ และจอโปรเจกเตอร์ โดยไม่ต้องติดตั้งโปรแกรม",
  },
];

const p =
  "m-0 text-[13.5px] leading-[1.75] text-ink-secondary md:text-[14.5px] md:leading-[1.8]";
const section = "border-t border-border px-4 py-6 md:px-8 md:py-9";
const h2 = "m-0 mb-3 text-lg md:mb-4 md:text-2xl";

export default function AboutPage() {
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
            เกี่ยวกับเรา
          </span>
        </div>
      </nav>

      {/* Header */}
      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          เกี่ยวกับ khuncool
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          คุณคูล (khuncool) คือเว็บไซต์รวมเครื่องมือครูและสื่อการสอนออนไลน์ภาษาไทยที่ใช้ได้ฟรี
          สร้างขึ้นเพื่อลดงานซ้ำ ๆ ที่กินเวลาครูในแต่ละวัน
          ให้ครูมีเวลาเหลือสำหรับนักเรียนมากขึ้น
        </p>
      </div>

      {/* Founder story */}
      <div className={section}>
        <h2 className={h2}>ใครอยู่เบื้องหลังคุณคูล</h2>
        <div className="mb-4 flex items-center gap-2.5">
          <Image
            src="/assets/khuncool-logo.webp"
            alt=""
            width={36}
            height={36}
            className="flex-none object-contain"
          />
          <div>
            <div className="text-sm font-bold md:text-base">
              ทีมคุณคูล โดยคุณอาวล์
            </div>
            <div className="text-[11.5px] text-ink-faint md:text-xs">
              ผู้ก่อตั้ง khuncool.com
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 md:max-w-[62ch] md:gap-3.5">
          <p className={p}>
            khuncool เริ่มต้นจากคุณอาวล์
            ซึ่งไม่ได้เป็นคุณครูและไม่ได้จบการศึกษาสายครุศาสตร์โดยตรง
            แต่ได้เข้ามาข้องเกี่ยวกับธุรกิจโรงเรียนของคุณพ่อ
            จนได้เห็นปัญหาที่คุณครูในโรงเรียนต้องเจอในแต่ละวันอย่างใกล้ชิด
          </p>
          <p className={p}>
            เครื่องมือบนคุณคูลจึงตั้งใจแก้งานรอบ ๆ การสอน มากกว่าตัวการสอนเอง
            เช่น การเรียกชื่อ การจัดกลุ่ม การคุมเวลากิจกรรม
            การบันทึกโฮมรูม และการหาสื่อที่เปิดใช้ได้ทันทีเป็นภาษาไทย
            งานเหล่านี้แต่ละอย่างใช้เวลาไม่มาก แต่รวมกันแล้วกินเวลาของครูไปมาก
          </p>
          <p className={p}>
            จากปัญหาที่เห็น จึงตัดสินใจสร้างเว็บไซต์นี้ขึ้นมา
            โดยมีเป้าหมายเดียวคือช่วยลดงานที่ไม่จำเป็นของคุณครู
            เครื่องมือทุกตัวบนเว็บนี้ถูกออกแบบจากปัญหาที่พบเจอจริงในโรงเรียน
            และพัฒนาต่อไปเรื่อย ๆ ตามฟีดแบ็กจากคุณครูที่ใช้งานจริง
          </p>
        </div>
      </div>

      {/* What we offer */}
      <div className={`${section} bg-surface-light`}>
        <h2 className={h2}>คุณคูลมีอะไรให้ครูบ้าง</h2>
        <div className="mt-3 flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3.5">
          {OFFER.map((o) => (
            <div
              key={o.head}
              className="rounded-2xl border border-border bg-surface-card p-3.5 md:p-4"
            >
              <div className="mb-1.5 flex items-center gap-2.5">
                <span className="text-lg md:text-[19px]">{o.icon}</span>
                <span className="text-sm font-bold md:text-[15.5px]">
                  {o.head}
                </span>
                <span className="ml-auto text-[11.5px] font-semibold text-ink-faint md:text-xs">
                  {o.count}
                </span>
              </div>
              <p className="m-0 mb-2 text-[13px] leading-[1.7] text-ink-secondary md:text-sm md:leading-[1.75]">
                {o.body}
              </p>
              <Link
                href={o.href}
                className="text-[13px] font-semibold text-primary underline md:text-sm"
              >
                {o.link}
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Principles */}
      <div className={section}>
        <h2 className={h2}>หลักที่เราใช้สร้างเครื่องมือ</h2>
        <div className="flex flex-col gap-4 md:max-w-[62ch]">
          {PRINCIPLES.map((x) => (
            <div key={x.head}>
              <h3 className="m-0 mb-1 text-[15px] md:text-base">{x.head}</h3>
              <p className={p}>{x.body}</p>
            </div>
          ))}
          <p className={p}>
            รายละเอียดเรื่องข้อมูลส่วนบุคคลและคุกกี้ทั้งหมดอยู่ใน{" "}
            <Link href="/privacy" className="font-semibold text-primary underline">
              นโยบายความเป็นส่วนตัว
            </Link>
          </p>
        </div>
      </div>

      {/* Editorial */}
      <div className={section}>
        <h2 className={h2}>เราเขียนบทความและทำสื่ออย่างไร</h2>
        <div className="flex flex-col gap-3 md:max-w-[62ch] md:gap-3.5">
          <p className={p}>
            บทความบนคุณคูลเขียนโดยทีมคุณคูล
            เมื่อบทความพูดถึงเครื่องมือบนเว็บ
            เราอธิบายจากสิ่งที่เครื่องมือทำได้จริงในวันที่เผยแพร่
            ไม่เขียนถึงฟีเจอร์ที่ยังไม่มี
            และบอกข้อจำกัดของเครื่องมือไว้ด้วยเมื่อมีผลต่อการใช้ในห้องเรียน
          </p>
          <p className={p}>
            เราเขียนให้ครูนำไปใช้ได้ในคาบถัดไป
            จึงเน้นขั้นตอน ตัวอย่างกิจกรรม และข้อควรระวัง
            มากกว่าการรวมลิงก์หรือคำโฆษณา
            ทุกบทความระบุวันที่เผยแพร่ไว้ให้ผู้อ่านตรวจสอบว่าข้อมูลยังเป็นปัจจุบันหรือไม่
          </p>
          <p className={p}>
            ถ้าพบข้อมูลที่ผิดหรือล้าสมัย ทั้งในบทความหรือในสื่อการสอน
            แจ้งเราได้ที่{" "}
            <Link href="/contact" className="font-semibold text-primary underline">
              หน้าติดต่อเรา
            </Link>
          </p>
        </div>
      </div>

      {/* Funding */}
      <div className={`${section} bg-surface-light`}>
        <h2 className={h2}>คุณคูลมีรายได้จากอะไร</h2>
        <div className="flex flex-col gap-3 md:max-w-[62ch] md:gap-3.5">
          <p className={p}>
            เครื่องมือทุกตัวใช้ฟรีและจะใช้ฟรีต่อไป
            ค่าเซิร์ฟเวอร์และค่าพัฒนามาจากสามทาง เราบอกไว้ตรง ๆ ดังนี้
          </p>
          <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[13.5px] leading-[1.7] text-ink-secondary md:text-[14.5px]">
            <li>
              โฆษณาบนบางหน้าของเว็บไซต์
              ซึ่งแสดงผ่านผู้ให้บริการโฆษณาตามที่ระบุไว้ในนโยบายความเป็นส่วนตัว
            </li>
            <li>
              ลิงก์สินค้าใน{" "}
              <Link href="/shop" className="font-semibold text-primary underline">
                ร้านค้าแนะนำ
              </Link>{" "}
              ซึ่งทีมงานอาจได้รับค่าคอมมิชชันเมื่อมีการสั่งซื้อ
              โดยไม่มีค่าใช้จ่ายเพิ่มจากผู้ซื้อ
            </li>
            <li>
              การสนับสนุนจากครูผ่าน{" "}
              <Link href="/support" className="font-semibold text-primary underline">
                เลี้ยงกาแฟคุณคูล
              </Link>
            </li>
          </ul>
          <p className={p}>
            รายได้เหล่านี้ไม่มีผลต่อการแนะนำเครื่องมือในบทความ
            และเราไม่ขายข้อมูลส่วนบุคคลของผู้ใช้ให้บุคคลที่สาม
          </p>
        </div>
      </div>

      {/* Contact — the anchor stays so older /about#contact links still land here */}
      <div id="contact" className={`${section} scroll-mt-20`}>
        <h2 className={h2}>ติดต่อเรา</h2>
        <div className="max-w-[62ch] rounded-2xl border border-border bg-surface-card p-3.5 md:p-4">
          <p className="m-0 text-[13.5px] leading-[1.7] text-ink-secondary md:text-[14.5px] md:leading-[1.75]">
            มีข้อเสนอแนะ พบปัญหาการใช้งาน หรืออยากให้ทำเครื่องมือเพิ่ม
            อีเมลถึงเราได้ที่{" "}
            <a
              href="mailto:khuncoolhub@gmail.com"
              className="font-semibold text-primary underline"
            >
              khuncoolhub@gmail.com
            </a>{" "}
            หรือดูวิธีแจ้งเรื่องแต่ละแบบให้เราช่วยได้เร็วขึ้นที่{" "}
            <Link href="/contact" className="font-semibold text-primary underline">
              หน้าติดต่อเรา
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
