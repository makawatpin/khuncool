import type { Metadata } from "next";
import BalloonDartsApp from "@/app/balloon-darts/BalloonDartsApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "เกมปาโป่งงานวัด" };

export default function Page() {
  return (
    <AppPage title="เกมปาโป่งงานวัด">
      <BalloonDartsApp />
    </AppPage>
  );
}
