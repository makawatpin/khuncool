import type { Metadata } from "next";
import { Suspense } from "react";
import MineTabs from "@/components/MineTabs";
import QuestionSetsApp from "./QuestionSetsApp";

export const metadata: Metadata = {
  title: "ชุดคำถามของฉัน เก็บคำถามไว้ใช้ซ้ำ | khuncool",
  description:
    "ใส่คำถามที่เดียว มีคำตอบด้วยก็ได้ แล้วเลือกเกมเล่นได้ทันที ล็อกอินแล้วซิงก์ใช้ได้ทุกเครื่อง",
  alternates: { canonical: "https://www.khuncool.com/question-sets" },
  robots: { index: false, follow: false },
};

export default function QuestionSetsPage() {
  return (
    <main className="flex-1 bg-page py-7 md:py-10">
      <MineTabs current="/question-sets" />
      <Suspense fallback={null}>
        <QuestionSetsApp />
      </Suspense>
    </main>
  );
}
