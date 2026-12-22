import type { Metadata } from "next";
import CookieConsent from "@/components/CookieConsent";
import OfflineIndicator from "@/components/OfflineIndicator";
import Zone from "@/components/home/Zone";
import HeroSection from "@/components/home/HeroSection";
import TasksSection from "@/components/home/TasksSection";
import SupportStrip from "@/components/support/SupportStrip";
import SeasonalSpotlight from "@/components/home/SeasonalSpotlight";
import GamesSection from "@/components/home/GamesSection";
import ArticlesSection from "@/components/home/ArticlesSection";
import AdSlot from "@/components/home/AdSlot";
import AffiliateProductsSection from "@/components/home/AffiliateProductsSection";

// The seasonal spotlight is chosen by date at render time, so the otherwise
// static page is rebuilt hourly to roll over at midnight.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "เครื่องมือครูและสื่อการสอนออนไลน์ฟรี | Khuncool",
  description:
    "รวมเครื่องมือครูและสื่อการสอนออนไลน์ฟรี วงล้อสุ่มชื่อ เกมเป็ดสุ่ม แบ่งกลุ่ม จับเวลา เช็กชื่อ และเกมภาษาอังกฤษ เปิดใช้บนเว็บได้ทันที",
  alternates: {
    canonical: "https://www.khuncool.com/",
  },
  openGraph: {
    type: "website",
    title: "เครื่องมือครูและสื่อการสอนออนไลน์ฟรี | Khuncool",
    description:
      "รวมเครื่องมือครู สื่อการสอน และเกมการเรียนรู้ เปิดใช้บนเว็บได้ทันที ไม่ต้องติดตั้ง",
    url: "https://www.khuncool.com/",
    images: ["https://www.khuncool.com/assets/random-student-picker-games-cover.webp"],
    locale: "th_TH",
  },
  twitter: {
    card: "summary_large_image",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "khuncool",
      url: "https://www.khuncool.com/",
      logo: "https://www.khuncool.com/assets/khuncool-logo.webp",
      email: "khuncoolhub@gmail.com",
      founder: {
        "@type": "Person",
        name: "อาวล์",
      },
    },
    {
      "@type": "WebSite",
      name: "khuncool",
      url: "https://www.khuncool.com/",
      inLanguage: "th-TH",
    },
    {
      "@type": "CollectionPage",
      name: "เครื่องมือครูและสื่อการสอนออนไลน์ฟรี",
      url: "https://www.khuncool.com/",
      inLanguage: "th-TH",
      description: "ศูนย์รวมเครื่องมือครู สื่อการสอนออนไลน์ และเกมการเรียนรู้สำหรับนักเรียน",
      mainEntity: {
        "@type": "ItemList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "วงล้อสุ่มชื่อนักเรียน", url: "https://www.khuncool.com/random-name-picker" },
          { "@type": "ListItem", position: 2, name: "เกมเป็ดสุ่มชื่อ", url: "https://www.khuncool.com/duck-race" },
          { "@type": "ListItem", position: 3, name: "สุ่มแบ่งกลุ่มนักเรียน", url: "https://www.khuncool.com/group-maker" },
          { "@type": "ListItem", position: 4, name: "เกมและสื่อภาษาอังกฤษ", url: "https://www.khuncool.com/media/english" },
        ],
      },
    },
  ],
};

export default function Home() {
  return (
    <main className="w-full flex-1 bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Zone tint="hero" hillsInto="tasks">
        <HeroSection />
      </Zone>
      <Zone tint="tasks" hillsInto="games">
        <TasksSection />
      </Zone>
      <Zone tint="games">
        <GamesSection />
      </Zone>
      <SeasonalSpotlight hillsInto="articles" />
      <Zone tint="articles">
        <ArticlesSection />
      </Zone>
      <Zone tint="plain">
        <div className="px-4 md:px-6 lg:px-8">
          <SupportStrip />
        </div>
        <AdSlot />
      </Zone>
      <Zone tint="shop">
        <AffiliateProductsSection />
      </Zone>
      <p className="mx-auto my-0 max-w-[1160px] px-4 pb-8 pt-7 text-[14px] leading-[1.8] text-ink-secondary md:px-6 md:text-[15px] lg:px-8">
        khuncool รวมเครื่องมือครูและสื่อการสอนออนไลน์สำหรับครูไทย ทั้งวงล้อสุ่มชื่อ เกมเป็ดสุ่มชื่อ สุ่มแบ่งกลุ่ม
        จับเวลา เช็กชื่อ และเกมตามวิชาสำหรับนักเรียน เปิดบนเว็บแล้วฉายขึ้นจอหน้าชั้นได้ทันที ใช้ฟรี ไม่ต้องติดตั้ง
      </p>

      <CookieConsent />
      <OfflineIndicator />
    </main>
  );
}
