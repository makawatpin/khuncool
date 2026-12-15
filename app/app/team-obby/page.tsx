import type { Metadata } from "next";
import TeamObbyApp from "@/app/team-obby/TeamObbyApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "แข่งทีมผ่านด่าน" };

export default function Page() {
  return (
    <AppPage title="แข่งทีมผ่านด่าน">
      <TeamObbyApp />
    </AppPage>
  );
}
