import type { Metadata } from "next";
import DailyCheckApp from "@/app/tools/_daily-check/DailyCheckApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "บันทึกการแปรงฟัน" };

export default function Page() {
  return (
    <AppPage title="บันทึกการแปรงฟัน">
      <DailyCheckApp kind="toothbrushing" />
    </AppPage>
  );
}
