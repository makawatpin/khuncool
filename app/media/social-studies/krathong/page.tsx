import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import KrathongStudio from "./KrathongStudio";

const URL = "https://www.khuncool.com/media/social-studies/krathong";

export const metadata: Metadata = {
  title: "ประดิษฐ์กระทงใบตอง 3 มิติ สื่อวันลอยกระทง | khuncool",
  description: "สื่อการสอนวันลอยกระทงแบบ 3 มิติ ให้นักเรียนลงมือทำกระทงครบทุกขั้น ตั้งแต่พับกลีบใบตอง ประดับดอกไม้ จุดธูปเทียน อธิษฐาน จนถึงลอยกระทง ใช้ฟรีบนเบราว์เซอร์และจอหน้าชั้น",
  keywords: ["สื่อวันลอยกระทง", "วิธีทำกระทง", "กระทงใบตอง", "สื่อการสอนประเพณีไทย", "สื่อสังคมศึกษา"],
  alternates: { canonical: URL },
  openGraph: { type: "website", title: "ประดิษฐ์กระทงใบตอง 3 มิติ | khuncool", description: "ทำกระทงใบตองครบทุกขั้นแล้วลอยในแม่น้ำยามคืนเพ็ญ", url: URL, locale: "th_TH" },
  twitter: { card: "summary_large_image" },
};

const jsonLd = { "@context": "https://schema.org", "@graph": [
  { "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://www.khuncool.com/" },
    { "@type": "ListItem", position: 2, name: "สื่อสังคมศึกษา", item: "https://www.khuncool.com/media/social-studies" },
    { "@type": "ListItem", position: 3, name: "ประดิษฐ์กระทงใบตอง 3 มิติ", item: URL },
  ]},
  { "@type": "WebApplication", name: "ประดิษฐ์กระทงใบตอง 3 มิติ", url: URL, applicationCategory: "EducationalApplication", operatingSystem: "Web", inLanguage: "th-TH", educationalLevel: "ประถมศึกษา", learningResourceType: "Interactive simulation", teaches: ["ประเพณีลอยกระทง", "วิธีทำกระทงใบตอง", "วัสดุธรรมชาติที่ย่อยสลายได้"], dateModified: "2026-11-10", author: { "@type": "Person", name: "คุณคูล", url: "https://www.khuncool.com/about" }, offers: { "@type": "Offer", price: "0", priceCurrency: "THB" } },
]};

export default function KrathongPage() {
  return <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}/>
    <nav aria-label="breadcrumb"><div className="flex items-center gap-1.5 px-4 pt-3.5 text-[11.5px] text-ink-faint md:gap-[7px] md:px-8 md:pt-[18px] md:text-[12.5px]"><Link href="/">หน้าแรก</Link><span>›</span><Link href="/media/social-studies">สื่อสังคมศึกษา</Link><span>›</span><span className="font-semibold text-ink-secondary" aria-current="page">ประดิษฐ์กระทงใบตอง</span></div></nav>
    <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4"><h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:text-[28px]">ประดิษฐ์กระทงใบตอง 3 มิติ 🪷</h1><p className="m-0 max-w-[68ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px]">ให้นักเรียนลงมือทำกระทงทีละขั้น ตั้งแต่พับกลีบใบตองกลัดรอบหยวกกล้วย ประดับดอกไม้ ปักธูปเทียนแล้วจุดไฟ อธิษฐานขอขมาพระแม่คงคา จนถึงลอยกระทงในแม่น้ำคืนวันเพ็ญเดือนสิบสอง ฉายบนจอหน้าชั้นหรือให้นักเรียนผลัดกันออกมาลองได้</p></div>
    <div className="px-2 pb-8 sm:px-4 md:px-8 md:pb-10"><KrathongStudio /></div>
    <div className="border-t border-border px-4 py-6 md:px-8 md:py-9"><h2 className="m-0 mb-3 text-lg md:text-2xl">สื่อการสอนที่เกี่ยวข้อง</h2><div className="flex flex-wrap gap-2.5"><Link href="/media/social-studies" className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline">🗺️ สื่อสังคมศึกษาทั้งหมด</Link><Link href="/random-name-picker" className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline">🎲 สุ่มชื่อคนออกมาลอง</Link><Link href="/timer" className="rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline">⏱ จับเวลา</Link></div></div>
  </main>;
}
