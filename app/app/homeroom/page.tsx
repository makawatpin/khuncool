import type { Metadata } from "next";
import HomeroomApp from "@/app/tools/homeroom/HomeroomApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "บันทึกโฮมรูม" };

export default function Page() {
  return (
    <AppPage title="บันทึกโฮมรูม">
      <HomeroomApp />
    </AppPage>
  );
}
