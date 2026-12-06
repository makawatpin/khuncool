import type { Metadata } from "next";
import MysteryBoardApp from "@/app/mystery-board/MysteryBoardApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "กระดานป้ายปริศนา" };

export default function Page() {
  return (
    <AppPage title="กระดานป้ายปริศนา">
      <MysteryBoardApp />
    </AppPage>
  );
}
