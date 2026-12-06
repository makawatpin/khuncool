import type { Metadata } from "next";
import QuestionApp from "@/app/random-question/QuestionApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "สุ่มคำถามหน้าชั้น" };

export default function Page() {
  return (
    <AppPage title="สุ่มคำถามหน้าชั้น">
      <QuestionApp />
    </AppPage>
  );
}
