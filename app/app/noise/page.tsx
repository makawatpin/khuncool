import type { Metadata } from "next";
import NoiseMeterApp from "@/app/classroom-noise-meter/NoiseMeterApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "วัดเสียงห้องเรียน" };

export default function Page() {
  return (
    <AppPage title="วัดเสียงห้องเรียน">
      <NoiseMeterApp />
    </AppPage>
  );
}
