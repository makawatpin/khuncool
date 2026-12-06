import type { Metadata } from "next";
import TodayBoard from "./TodayBoard";

export const metadata: Metadata = { title: { absolute: "วันนี้ | แอปครู khuncool" } };

export default function Page() {
  return <TodayBoard />;
}
