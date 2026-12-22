import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import BubblePopApp from "./BubblePopApp";

const URL = "https://www.khuncool.com/media/ar/bubble-pop";

export const metadata: Metadata = {
  title: "เกมจับฟองคำตอบ เกม AR แตะฟองด้วยมือ ใช้กล้องจับท่า | khuncool",
  description: "ฟองที่มีคำลอยขึ้นบนจอ นักเรียนเอามือแตะฟองที่ถูกหน้ากล้องไอแพด มือถือ หรือโน้ตบุ๊ก เช่น คำที่สะกดถูก หรือสัตว์เลี้ยงลูกด้วยนม ใช้คำของครูเองได้ทุกวิชา แข่งทีมหรือเล่นสนุก ใช้ฟรี",
  keywords: ["เกม AR สื่อการสอน", "เกมจับฟอง", "เกมใช้กล้อง", "เกมคำสะกดถูก", "สื่อการสอนขยับตัว"],
  alternates: { canonical: URL },
  openGraph: { type: "website", title: "จับฟองคำตอบ เกม AR แตะฟองด้วยมือ | khuncool", description: "ฟองคำลอยขึ้นมา เอามือแตะฟองที่ถูกหน้ากล้อง", url: URL, locale: "th_TH", images: [{ url: "https://www.khuncool.com/assets/game-covers/bubble-pop.webp", alt: "เกมจับฟองคำตอบ ฟองคำลอยอยู่ใต้โจทย์บนจอ" }] },
  twitter: { card: "summary_large_image" },
};

const jsonLd = { "@context": "https://schema.org", "@graph": [
  { "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://www.khuncool.com/" },
    { "@type": "ListItem", position: 2, name: "สื่อการสอน", item: "https://www.khuncool.com/media" },
    { "@type": "ListItem", position: 3, name: "เกม AR", item: "https://www.khuncool.com/media/ar" },
    { "@type": "ListItem", position: 4, name: "จับฟองคำตอบ", item: URL },
  ]},
  { "@type": "WebApplication", name: "จับฟองคำตอบ", url: URL, applicationCategory: "EducationalApplication", operatingSystem: "Web", inLanguage: "th-TH", educationalLevel: "ประถมศึกษาและมัธยมศึกษาตอนต้น", learningResourceType: "Educational game", dateModified: "2026-12-22", author: { "@type": "Person", name: "คุณคูล", url: "https://www.khuncool.com/about" }, description: "เกมตอบคำถามด้วยการเอามือแตะฟองคำที่ถูกหน้ากล้อง", offers: { "@type": "Offer", price: "0", priceCurrency: "THB" } },
]};

const chip = "rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline";

export default function BubblePopPage() {
  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="breadcrumb">
        <div className="flex items-center gap-1.5 px-4 pt-3.5 text-[11.5px] text-ink-faint md:px-8 md:pt-[18px] md:text-[12.5px]">
          <Link href="/">หน้าแรก</Link><span>›</span><Link href="/media">สื่อการสอน</Link><span>›</span><Link href="/media/ar">เกม AR</Link><span>›</span>
          <span className="font-semibold text-ink-secondary" aria-current="page">จับฟองคำตอบ</span>
        </div>
      </nav>
      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:text-[28px]">จับฟองคำตอบ 🫧</h1>
        <p className="m-0 max-w-[68ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px]">
          ฟองที่มีคำลอยขึ้นมา นักเรียนออกมาทีละคนแล้วเอามือแตะฟองที่ถูก เช่น “คำที่สะกดถูก” หรือ “สัตว์เลี้ยงลูกด้วยนม”
          เล่นได้สองแบบ คือเก็บหลายฟองแข่งกับเวลา หรือข้อละฟอง ใช้ชุดกิจกรรมของครูหรือพิมพ์คำใส่ในเกมก็ได้
        </p>
      </div>
      <div className="px-2 pb-8 sm:px-4 md:px-8 md:pb-10"><BubblePopApp /></div>
      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:text-2xl">วิธีเล่นในห้องเรียน</h2>
        <ol className="m-0 mb-6 grid max-w-[72ch] gap-1.5 pl-5 text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px]">
          <li>วางอุปกรณ์ไว้หน้าห้องให้กล้องหันหานักเรียน แล้วสะท้อนจอขึ้นโปรเจกเตอร์</li>
          <li>เลือกวิธีเล่น แล้วเลือกชุดกิจกรรม หรือพิมพ์คำแบบ <code>โจทย์ | คำที่ถูก | คำที่ผิด</code></li>
          <li>แบบเก็บหลายฟอง ให้ใส่โจทย์เดียวกันหลายบรรทัด เพื่อให้โจทย์นั้นมีคำที่ถูกหลายคำ</li>
          <li>เปิดกล้อง ให้นักเรียนยืนห่างประมาณ 2 เมตร จนจอขึ้นว่า “พร้อมแล้ว!”</li>
          <li>กด Space เพื่อปล่อยฟอง นักเรียนยกมือไปค้างบนฟองที่คิดว่าถูกครู่เดียว ฟองจะแตก มือที่ปล่อยไว้ข้างตัวไม่นับ</li>
          <li>กล้องพลาดหรือไม่มีกล้อง ครูหรือนักเรียนแตะฟองบนจอแทนได้</li>
        </ol>
        <h2 className="m-0 mb-3 text-lg md:text-2xl">ลิงก์ที่เกี่ยวข้อง</h2>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/media/ar" className={chip}>📷 เกม AR ทั้งหมด</Link>
          <Link href="/sets" className={chip}>✏️ สร้างชุดกิจกรรม</Link>
          <Link href="/group-maker" className={chip}>👥 สุ่มแบ่งกลุ่ม</Link>
        </div>
      </div>
    </main>
  );
}
