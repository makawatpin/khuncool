import type { Metadata } from "next";
import ScoreboardApp from "@/app/group-scoreboard/ScoreboardApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "กระดานคะแนนกลุ่ม" };

export default function Page() {
  return (
    <AppPage title="กระดานคะแนนกลุ่ม">
      <ScoreboardApp />
    </AppPage>
  );
}
