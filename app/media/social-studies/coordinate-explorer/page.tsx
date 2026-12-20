import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import CoordinateExplorerApp from "./CoordinateExplorerApp";

const URL = "https://www.khuncool.com/media/social-studies/coordinate-explorer";

export const metadata: Metadata = {
  title: "เกมนักสำรวจตามพิกัด ภูมิศาสตร์ ป.6 ละติจูด ลองจิจูด | khuncool",
  description: "เกมภูมิศาสตร์ ป.6 ฉายหน้าชั้น ทีมผลัดกันปักหมุดบนแผนที่อาเซียนตามละติจูด ลองจิจูด ทิศ มาตราส่วน ภูมิประเทศ และภัยพิบัติ หมุดซ่อนจนเฉลยพร้อมกัน ใช้ฟรีบนไอแพดและคอมพิวเตอร์",
  keywords: ["เกมภูมิศาสตร์ ป.6", "ละติจูด ลองจิจูด", "สื่อการสอนภูมิศาสตร์", "แผนที่อาเซียน", "เกมสังคมศึกษา"],
  alternates: { canonical: URL },
  openGraph: { type: "website", title: "นักสำรวจตามพิกัด เกมภูมิศาสตร์ ป.6 | khuncool", description: "ปักหมุดตามพิกัดบนแผนที่อาเซียน แข่งกันเป็นทีมทั้งห้อง", url: URL, locale: "th_TH", images: [{ url: "https://www.khuncool.com/assets/game-covers/coordinate-explorer.webp", alt: "เกมนักสำรวจตามพิกัด แผนที่อาเซียนและหมุดของแต่ละทีม" }] },
  twitter: { card: "summary_large_image" },
};

const jsonLd = { "@context": "https://schema.org", "@graph": [
  { "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://www.khuncool.com/" },
    { "@type": "ListItem", position: 2, name: "สื่อสังคมศึกษา", item: "https://www.khuncool.com/media/social-studies" },
    { "@type": "ListItem", position: 3, name: "นักสำรวจตามพิกัด", item: URL },
  ]},
  { "@type": "WebApplication", name: "นักสำรวจตามพิกัด", url: URL, applicationCategory: "EducationalApplication", operatingSystem: "Web", inLanguage: "th-TH", educationalLevel: "ประถมศึกษาปีที่ 5–6", learningResourceType: "Educational game", teaches: ["ละติจูดและลองจิจูด", "ทิศและมาตราส่วน", "ลักษณะภูมิประเทศของไทยและอาเซียน", "ภัยพิบัติทางธรรมชาติ"], dateModified: "2026-12-21", author: { "@type": "Person", name: "คุณคูล", url: "https://www.khuncool.com/about" }, description: "เกมปักหมุดบนแผนที่อาเซียนตามพิกัดและภูมิประเทศ แข่งขันเป็นทีม 60 ภารกิจ", offers: { "@type": "Offer", price: "0", priceCurrency: "THB" } },
]};

const chip = "rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-ink no-underline";

export default function CoordinateExplorerPage() {
  return <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}/>
    <nav aria-label="breadcrumb"><div className="flex items-center gap-1.5 px-4 pt-3.5 text-[11.5px] text-ink-faint md:gap-[7px] md:px-8 md:pt-[18px] md:text-[12.5px]"><Link href="/">หน้าแรก</Link><span>›</span><Link href="/media/social-studies">สื่อสังคมศึกษา</Link><span>›</span><span className="font-semibold text-ink-secondary" aria-current="page">นักสำรวจตามพิกัด</span></div></nav>
    <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4"><h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:text-[28px]">นักสำรวจตามพิกัด 🗺️</h1><p className="m-0 max-w-[68ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px]">ทีมผลัดกันปักหมุดบนแผนที่อาเซียนตามโจทย์ ละติจูด ลองจิจูด ทิศ มาตราส่วน ภูมิประเทศ และภัยพิบัติ หมุดซ่อนไว้จนครูกดเฉลยพร้อมกัน ใกล้คำตอบกว่าได้คะแนนมากกว่า ครูแตะบนไอแพดแล้วสะท้อนจอขึ้นโปรเจกเตอร์ได้เลย</p></div>
    <div className="px-2 pb-8 sm:px-4 md:px-8 md:pb-10"><CoordinateExplorerApp /></div>
    <div className="border-t border-border px-4 py-6 md:px-8 md:py-9"><h2 className="m-0 mb-3 text-lg md:text-2xl">วิธีเล่นในห้องเรียน</h2><ol className="m-0 mb-6 grid max-w-[72ch] gap-1.5 pl-5 text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px]"><li>แบ่งนักเรียน 2–6 ทีม ตั้งชื่อทีม เลือกจำนวนรอบและหมวดภารกิจ</li><li>แต่ละรอบ ลูกโลกหมุนมาที่อาเซียนแล้วคลี่เป็นแผนที่ พร้อมโจทย์</li><li>ทีมผลัดกันบอกตำแหน่ง ครูแตะปักหมุดแทน แล้วกดยืนยัน หมุดจะซ่อนไว้</li><li>ครบทุกทีมแล้วกดเฉลย ดูระยะห่าง วงทอง เงิน ทองแดง และความรู้สั้น ๆ</li></ol>
      <h2 className="m-0 mb-3 text-lg md:text-2xl">สื่อการสอนที่เกี่ยวข้อง</h2><div className="flex flex-wrap gap-2.5"><Link href="/media/social-studies" className={chip}>🗺️ สื่อสังคมศึกษาทั้งหมด</Link><Link href="/media/social-studies/asean-matching" className={chip}>🌏 เกมจับคู่ภาพอาเซียน</Link><Link href="/group-maker" className={chip}>👥 สุ่มแบ่งกลุ่ม</Link></div></div>
  </main>;
}
