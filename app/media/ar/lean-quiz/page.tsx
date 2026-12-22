import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import LeanQuizApp from "./LeanQuizApp";

const URL = "https://www.khuncool.com/media/ar/lean-quiz";

export const metadata: Metadata = {
  title: "เกมเอียงตอบ เกม AR ตอบคำถามด้วยการขยับตัว ใช้กล้องจับท่า | khuncool",
  description: "เกมตอบคำถามหน้าชั้น คำตอบ A ซ้าย B ขวา นักเรียนเดินไปยืนฝั่งที่คิดว่าถูก กล้องไอแพด มือถือ หรือโน้ตบุ๊กตัดสินให้ ใช้ชุดกิจกรรมของครูได้ทุกวิชา แข่งทีมหรือเล่นสนุก ใช้ฟรี",
  keywords: ["เกม AR สื่อการสอน", "เกมตอบคำถามหน้าชั้น", "เกมใช้กล้อง", "เกมถูกผิด", "สื่อการสอนขยับตัว"],
  alternates: { canonical: URL },
  openGraph: { type: "website", title: "เอียงตอบ เกม AR ตอบด้วยการขยับตัว | khuncool", description: "คำตอบ A ซ้าย B ขวา เดินไปยืนฝั่งที่ถูก กล้องตัดสินให้", url: URL, locale: "th_TH", images: [{ url: "https://www.khuncool.com/assets/game-covers/lean-quiz.webp", alt: "เกมเอียงตอบ คำถามบนจอและคำตอบสองฝั่ง" }] },
  twitter: { card: "summary_large_image" },
};

const jsonLd = { "@context": "https://schema.org", "@graph": [
  { "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://www.khuncool.com/" },
    { "@type": "ListItem", position: 2, name: "สื่อการสอน", item: "https://www.khuncool.com/media" },
    { "@type": "ListItem", position: 3, name: "เกม AR", item: "https://www.khuncool.com/media/ar" },
    { "@type": "ListItem", position: 4, name: "เอียงตอบ", item: URL },
  ]},
  { "@type": "WebApplication", name: "เอียงตอบ", url: URL, applicationCategory: "EducationalApplication", operatingSystem: "Web", inLanguage: "th-TH", educationalLevel: "ประถมศึกษาและมัธยมศึกษาตอนต้น", learningResourceType: "Educational game", dateModified: "2026-12-22", author: { "@type": "Person", name: "คุณคูล", url: "https://www.khuncool.com/about" }, description: "เกมตอบคำถามสองตัวเลือกด้วยการเดินไปยืนฝั่งซ้ายหรือขวาหน้ากล้อง", offers: { "@type": "Offer", price: "0", priceCurrency: "THB" } },
]};

const chip = "rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline";

export default function LeanQuizPage() {
  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="breadcrumb">
        <div className="flex items-center gap-1.5 px-4 pt-3.5 text-[11.5px] text-ink-faint md:px-8 md:pt-[18px] md:text-[12.5px]">
          <Link href="/">หน้าแรก</Link><span>›</span><Link href="/media">สื่อการสอน</Link><span>›</span><Link href="/media/ar">เกม AR</Link><span>›</span>
          <span className="font-semibold text-ink-secondary" aria-current="page">เอียงตอบ</span>
        </div>
      </nav>
      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:text-[28px]">เอียงตอบ ↔️</h1>
        <p className="m-0 max-w-[68ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px]">
          คำถามขึ้นจอ คำตอบ A อยู่ซ้าย B อยู่ขวา นักเรียนออกมาทีละคนแล้วเดินไปยืนฝั่งที่คิดว่าถูก เปลี่ยนใจได้จนนับถอยหลังหมด
          กล้องจะตัดสินให้ ใช้คำถามจากชุดกิจกรรมของครู หรือพิมพ์ใส่ในเกมเองก็ได้
        </p>
      </div>
      <div className="px-2 pb-8 sm:px-4 md:px-8 md:pb-10"><LeanQuizApp /></div>
      <div className="border-t border-border px-4 py-6 md:px-8 md:py-9">
        <h2 className="m-0 mb-3 text-lg md:text-2xl">วิธีเล่นในห้องเรียน</h2>
        <ol className="m-0 mb-6 grid max-w-[72ch] gap-1.5 pl-5 text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px]">
          <li>วางอุปกรณ์ไว้หน้าห้องให้กล้องหันหานักเรียน แล้วสะท้อนจอขึ้นโปรเจกเตอร์</li>
          <li>เลือกชุดกิจกรรม หรือพิมพ์คำถามแบบ <code>คำถาม | คำตอบถูก | ตัวหลอก</code> แล้วเลือกแข่งทีมหรือเล่นสนุก</li>
          <li>เปิดกล้อง ให้นักเรียนยืนห่างประมาณ 2 เมตร จนจอขึ้นว่า “พร้อมแล้ว!”</li>
          <li>กด Space เพื่อนับถอยหลัง นักเรียนเดินไปยืนฝั่ง A หรือ B หมดเวลาแล้วเฉลยทันที</li>
          <li>กล้องพลาดหรือไม่มีกล้อง ครูกดปุ่ม ← → หรือแตะฝั่งบนจอแทนได้</li>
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
