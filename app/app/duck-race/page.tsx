import type { Metadata } from "next";
import DuckRaceApp from "@/app/duck-race/DuckRaceApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "แข่งเป็ดสุ่มชื่อ" };

export default function Page() {
  return (
    <AppPage title="แข่งเป็ดสุ่มชื่อ">
      <DuckRaceApp />
    </AppPage>
  );
}
