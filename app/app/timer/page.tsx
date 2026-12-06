import type { Metadata } from "next";
import TimerApp from "@/app/timer/TimerApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "จับเวลา" };

export default function Page() {
  return (
    <AppPage title="จับเวลา">
      <TimerApp />
    </AppPage>
  );
}
