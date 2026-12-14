import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "@/components/SiteLink";
import GameMakerApp from "./GameMakerApp";

// Temporary page until Task 9 adds the guide, FAQ and structured data.
export const metadata: Metadata = {
  title: "สร้างเกมจากคำศัพท์ของครู | khuncool",
  description:
    "กรอกคำกับความหมายครั้งเดียว แล้วเล่นเป็นเกมจับคู่ ตอบคำถาม บัตรคำ หรือเรียงอักษร ฉายขึ้นจอหน้าห้องได้ทันที",
  robots: { index: false },
};

export default function GameMakerPage() {
  return (
    <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white">
      <nav aria-label="breadcrumb">
        <div className="flex items-center gap-1.5 px-4 pt-3.5 text-[11.5px] text-ink-faint md:gap-[7px] md:px-8 md:pt-[18px] md:text-[12.5px]">
          <Link href="/" className="text-ink-faint">
            หน้าแรก
          </Link>
          <span aria-hidden="true">›</span>
          <Link href="/tools" className="text-ink-faint">
            เครื่องมือครู
          </Link>
          <span aria-hidden="true">›</span>
          <span className="font-semibold text-ink-secondary" aria-current="page">
            สร้างเกมจากคำศัพท์
          </span>
        </div>
      </nav>

      <div className="px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:mb-2 md:text-[28px]">
          สร้างเกมจากคำศัพท์ของครู
        </h1>
        <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px] md:leading-[1.7]">
          กรอกคำกับความหมายครั้งเดียว แล้วเลือกเล่นเป็นเกมไหนก็ได้ ฉายขึ้นจอให้ทั้งห้องเล่นด้วยกัน
        </p>
      </div>

      <div className="px-4 pb-8 md:px-8 md:pb-10">
        <Suspense fallback={null}>
          <GameMakerApp />
        </Suspense>
      </div>
    </main>
  );
}
