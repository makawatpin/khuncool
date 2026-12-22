import type { Metadata } from "next";
import DailyCheckApp from "@/app/tools/_daily-check/DailyCheckApp";
import { toIsoDate } from "@/lib/dailyCheck/days";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "บันทึกการดื่มนม" };

export default function Page() {
  return (
    <AppPage title="บันทึกการดื่มนม">
      <DailyCheckApp kind="milk" builtOn={toIsoDate(new Date())} />
    </AppPage>
  );
}
