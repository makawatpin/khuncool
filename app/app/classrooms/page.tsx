import type { Metadata } from "next";
import ClassroomsApp from "@/app/classrooms/ClassroomsApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "ห้องเรียนของฉัน" };

export default function Page() {
  return (
    <AppPage title="ห้องเรียนของฉัน" hideTitle>
      <ClassroomsApp embedded />
    </AppPage>
  );
}
