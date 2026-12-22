/*
 * Everything the teacher web app links to. All of it lives under /app, so it
 * stays inside the shell (client navigation, no ads). Leaving for the public
 * site is a plain <a> that reloads the page (see SiteOnly).
 */

export interface AppNavItem {
  href: string;
  title: string;
  /** Short label for the mobile tab bar. */
  short: string;
  icon: string;
  /** Tint behind the icon, the same per-app colours as /apps and /account. */
  tint: string;
}

export const HOME: AppNavItem = {
  href: "/app",
  title: "วันนี้",
  short: "วันนี้",
  icon: "🏠",
  tint: "#E1E3FD",
};

/** In the order a morning goes: attendance feeds absentees into the other two. */
export const DAILY: AppNavItem[] = [
  { href: "/app/attendance", title: "เช็กชื่อนักเรียน", short: "เช็กชื่อ", icon: "✅", tint: "#D0FBEF" },
  { href: "/app/toothbrushing", title: "บันทึกการแปรงฟัน", short: "แปรงฟัน", icon: "🪥", tint: "#E0F7FA" },
  { href: "/app/milk", title: "บันทึกการดื่มนม", short: "ดื่มนม", icon: "🥛", tint: "#FFF4D6" },
];

export const RECORDS: AppNavItem[] = [
  { href: "/app/homeroom", title: "บันทึกโฮมรูม", short: "โฮมรูม", icon: "📋", tint: "#E1E3FD" },
  { href: "/app/savings", title: "ออมเงินนักเรียน", short: "ออมเงิน", icon: "💰", tint: "#FFEAD5" },
  { href: "/app/classrooms", title: "ห้องเรียนของฉัน", short: "ห้องเรียน", icon: "🏫", tint: "#F1F3F6" },
  { href: "/app/question-sets", title: "ชุดคำถามของฉัน", short: "ชุดคำถาม", icon: "📝", tint: "#D0FBEF" },
];

/** Classroom tools, the same components as the public pages, inside the shell. */
export const CLASS_TOOLS: AppNavItem[] = [
  { href: "/app/wheel", title: "วงล้อสุ่มชื่อ", short: "สุ่มชื่อ", icon: "🎡", tint: "#E1E3FD" },
  { href: "/app/groups", title: "สุ่มแบ่งกลุ่ม", short: "แบ่งกลุ่ม", icon: "🔀", tint: "#E1E3FD" },
  { href: "/app/timer", title: "จับเวลา", short: "จับเวลา", icon: "⏱️", tint: "#D0FBEF" },
  { href: "/app/scoreboard", title: "กระดานคะแนนกลุ่ม", short: "คะแนน", icon: "🏆", tint: "#FFF4D6" },
  { href: "/app/noise", title: "วัดเสียงห้องเรียน", short: "วัดเสียง", icon: "🎤", tint: "#FFEAD5" },
  { href: "/app/questions", title: "สุ่มคำถามหน้าชั้น", short: "สุ่มคำถาม", icon: "🎯", tint: "#FFE4E6" },
  { href: "/app/mystery", title: "กระดานป้ายปริศนา", short: "ป้ายปริศนา", icon: "🎁", tint: "#E1E3FD" },
  { href: "/app/game-maker", title: "สร้างเกมจากคำศัพท์", short: "สร้างเกม", icon: "🎮", tint: "#E1E3FD" },
  { href: "/app/duck-race", title: "แข่งเป็ดสุ่มชื่อ", short: "แข่งเป็ด", icon: "🦆", tint: "#FFF4D6" },
  { href: "/app/mountain-climb", title: "แข่งปีนเขาสุ่มชื่อ", short: "ปีนเขา", icon: "🧗", tint: "#D0FBEF" },
  { href: "/app/balloon-darts", title: "เกมปาโป่งงานวัด", short: "ปาโป่ง", icon: "🎈", tint: "#FFE4E6" },
  { href: "/app/team-obby", title: "แข่งทีมผ่านด่าน", short: "ผ่านด่าน", icon: "🏃", tint: "#D0FBEF" },
  { href: "/app/lean-quiz", title: "เกม AR เอียงตอบ", short: "เอียงตอบ", icon: "↔️", tint: "#E1E3FD" },
  { href: "/app/bubble-pop", title: "เกม AR จับฟองคำตอบ", short: "จับฟอง", icon: "🫧", tint: "#E0F7FA" },
];

export const ALL_APP_PAGES: AppNavItem[] = [HOME, ...DAILY, ...RECORDS, ...CLASS_TOOLS];

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(href + "/");
}
