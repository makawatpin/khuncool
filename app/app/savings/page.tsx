import type { Metadata } from "next";
import SavingsApp from "@/app/tools/savings/SavingsApp";
import AppPage from "../AppPage";

export const metadata: Metadata = { title: "ออมเงินนักเรียน" };

export default function Page() {
  return (
    <AppPage title="ออมเงินนักเรียน">
      <SavingsApp />
    </AppPage>
  );
}
