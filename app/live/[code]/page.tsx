import type { Metadata } from "next";
import LivePlayer from "../LivePlayer";

export const metadata: Metadata = {
  title: "เข้าห้องเกม | khuncool",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <LivePlayer code={(await params).code} />;
}
