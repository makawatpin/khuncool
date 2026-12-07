import type { Metadata } from "next";
import { KhuncoolOverviewArticle } from "../_components/KhuncoolOverviewArticle";
import { overviewConfigs } from "../_components/khuncoolOverviewConfigs";

const config = overviewConfigs["10-free-teaching-tools"];
export const metadata: Metadata = {
  title: `${config.title} | Khuncool`,
  description: "จับคู่ 10 สื่อการสอนออนไลน์ใช้ฟรีกับปัญหาที่ครูเจอบ่อย เด็กไม่ตอบ จัดกลุ่มแล้วทะเลาะ คาบไม่พอ ห้องเสียงดัง และงานเช็กชื่อ พร้อมตัวอย่างใช้จริงและข้อจำกัดของแต่ละตัว",
  alternates: { canonical: "https://www.khuncool.com/blog/10-free-teaching-tools" },
  openGraph: { type: "article", title: config.title, description: config.lead, images: [config.cover], locale: "th_TH" },
  twitter: { card: "summary_large_image", title: config.title, description: config.lead, images: [config.cover] },
};
export default function Page() { return <KhuncoolOverviewArticle config={config} />; }
