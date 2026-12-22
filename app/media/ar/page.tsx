import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/SiteLink";
import { AR_MEDIA } from "./data";
import { PRIVACY_NOTE } from "./_camera/CameraCheck";

const URL = "https://www.khuncool.com/media/ar";

export const metadata: Metadata = {
  title: "เกม AR ใช้กล้องจับท่า สื่อการสอนให้นักเรียนขยับตัว | khuncool",
  description: "เกมสื่อการสอนที่ใช้กล้องไอแพด มือถือ หรือโน้ตบุ๊กจับการเคลื่อนไหวของนักเรียน ฉายโปรเจกเตอร์หน้าชั้น ประมวลผลภาพในเครื่อง ไม่ส่งภาพออก ใช้ฟรี",
  alternates: { canonical: URL },
  openGraph: { type: "website", title: "เกม AR ใช้กล้องจับท่า | khuncool", description: "ให้นักเรียนตอบด้วยการขยับตัวหน้ากล้อง", url: URL, locale: "th_TH" },
};

export default function ArMediaPage() {
  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 bg-white">
      <nav aria-label="breadcrumb">
        <div className="flex items-center gap-1.5 px-4 pt-3.5 text-[11.5px] text-ink-faint md:px-8 md:pt-[18px] md:text-[12.5px]">
          <Link href="/">หน้าแรก</Link><span>›</span><Link href="/media">สื่อการสอน</Link><span>›</span>
          <span className="font-semibold text-ink-secondary" aria-current="page">เกม AR</span>
        </div>
      </nav>
      <div className="px-4 pb-4 pt-3 md:px-8 md:pt-4">
        <h1 className="m-0 mb-1.5 text-[22px] leading-[1.32] md:text-[28px]">เกม AR ใช้กล้องจับท่า 📷</h1>
        <p className="m-0 max-w-[68ch] text-[13.5px] leading-[1.65] text-ink-secondary md:text-[14.5px]">
          วางไอแพด มือถือ หรือโน้ตบุ๊กไว้หน้าห้อง ฉายขึ้นโปรเจกเตอร์ แล้วให้นักเรียนตอบคำถามด้วยการขยับตัวหน้ากล้อง
          ไม่ต้องลงแอป ไม่ต้องมีอุปกรณ์เสริม
        </p>
        <p className="m-0 mt-2 text-[13px] font-semibold text-success">🔒 {PRIVACY_NOTE}</p>
      </div>
      <div className="grid grid-cols-1 gap-3 px-4 pb-10 sm:grid-cols-2 md:px-8 lg:grid-cols-3">
        {AR_MEDIA.map((m) => {
          const body = (
            <>
              <div className="relative flex aspect-video items-center justify-center overflow-hidden text-[44px]" style={{ background: m.bg }}>
                {m.image ? <Image src={m.image} alt={`ภาพประกอบเกม ${m.title}`} fill sizes="(max-width: 640px) 100vw, 360px" className="object-cover" /> : m.icon}
              </div>
              <div className="p-3.5">
                <div className="mb-1 flex items-center gap-2">
                  <h2 className="m-0 text-[16px]">{m.title}</h2>
                  <span className={`rounded-pill px-2 py-0.5 text-[11px] font-semibold ${m.href ? "bg-success-bg text-success" : "bg-surface-panel text-ink-muted"}`}>{m.status}</span>
                </div>
                <p className="m-0 mb-2 text-[13px] leading-[1.6] text-ink-secondary">{m.short}</p>
                <p className="m-0 text-[12px] text-ink-muted">{m.grade} · {m.time}</p>
              </div>
            </>
          );
          return m.href ? (
            <Link key={m.title} href={m.href} className="overflow-hidden rounded-2xl border border-border text-inherit no-underline hover:border-[#C6C9FB]">{body}</Link>
          ) : (
            <div key={m.title} className="overflow-hidden rounded-2xl border border-dashed border-border opacity-80">{body}</div>
          );
        })}
      </div>
    </main>
  );
}
