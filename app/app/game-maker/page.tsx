import type { Metadata } from "next";
import { Suspense } from "react";
import GameMakerApp from "@/app/game-maker/GameMakerApp";
import { APP_ROUTES } from "@/app/game-maker/routes";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "สร้างเกมจากคำศัพท์" };

export default function Page() {
  return (
    <AppPage title="สร้างเกมจากคำศัพท์">
      <Suspense fallback={null}>
        <GameMakerApp routes={APP_ROUTES} />
      </Suspense>
    </AppPage>
  );
}
