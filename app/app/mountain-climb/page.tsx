import type { Metadata } from "next";
import MountainClimbApp from "@/app/mountain-climb/MountainClimbApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "แข่งปีนเขาสุ่มชื่อ" };

export default function Page() {
  return (
    <AppPage title="แข่งปีนเขาสุ่มชื่อ">
      <MountainClimbApp />
    </AppPage>
  );
}
