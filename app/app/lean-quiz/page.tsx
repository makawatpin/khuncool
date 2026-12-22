import type { Metadata } from "next";
import LeanQuizApp from "@/app/media/ar/lean-quiz/LeanQuizApp";
import { APP_ROUTES } from "@/app/game-maker/routes";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "เกม AR เอียงตอบ" };

export default function Page() {
  return (
    <AppPage title="เกม AR เอียงตอบ">
      <LeanQuizApp setsHref={APP_ROUTES.home} />
    </AppPage>
  );
}
