import type { Metadata } from "next";
import QuestionSetsApp from "@/app/question-sets/QuestionSetsApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "ชุดคำถามของฉัน" };

export default function Page() {
  return (
    <AppPage title="ชุดคำถามของฉัน" hideTitle>
      <QuestionSetsApp embedded />
    </AppPage>
  );
}
