import type { Metadata } from "next";
import DailyCheckApp from "@/app/tools/_daily-check/DailyCheckApp";
import { toIsoDate } from "@/lib/dailyCheck/days";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "เช็กชื่อนักเรียน" };

export default function Page() {
  return (
    <AppPage title="เช็กชื่อนักเรียน">
      <DailyCheckApp kind="attendance" builtOn={toIsoDate(new Date())} />
    </AppPage>
  );
}
