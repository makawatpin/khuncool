import type { Metadata } from "next";
import WheelApp from "@/app/random-name-picker/WheelApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "วงล้อสุ่มชื่อ" };

export default function Page() {
  return (
    <AppPage title="วงล้อสุ่มชื่อ">
      <WheelApp />
    </AppPage>
  );
}
