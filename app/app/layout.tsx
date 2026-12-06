import type { Metadata, Viewport } from "next";
import AppShell from "./AppShell";

/* The teacher web app. Not for search: the public, indexable version of each
   tool lives under /tools (and /classrooms). No AdSense here (see SiteOnly). */
export const metadata: Metadata = {
  title: {
    default: "แอปครู | khuncool",
    template: "%s | แอปครู khuncool",
  },
  robots: { index: false, follow: false },
  // Installable as its own app, scoped to /app (public/app.webmanifest).
  manifest: "/app.webmanifest",
  appleWebApp: { capable: true, title: "แอปครู", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#5C5EE6" };

export default function TeacherAppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
