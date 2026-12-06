import type { Metadata } from "next";
import GroupsApp from "@/app/group-maker/GroupsApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "สุ่มแบ่งกลุ่ม" };

export default function Page() {
  return (
    <AppPage title="สุ่มแบ่งกลุ่ม">
      <GroupsApp />
    </AppPage>
  );
}
