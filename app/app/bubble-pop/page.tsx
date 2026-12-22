import type { Metadata } from "next";
import BubblePopApp from "@/app/media/ar/bubble-pop/BubblePopApp";
import { APP_ROUTES } from "@/app/game-maker/routes";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "เกม AR จับฟองคำตอบ" };

export default function Page() {
  return (
    <AppPage title="เกม AR จับฟองคำตอบ">
      <BubblePopApp setsHref={APP_ROUTES.home} />
    </AppPage>
  );
}
