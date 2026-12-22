/** AR games: played by moving in front of the device camera. One entry per game. */
export type ArMedia = {
  title: string;
  icon: string;
  bg: string;
  image?: string;
  short: string;
  grade: string;
  time: string;
  status: string;
  href?: string;
};

export const AR_MEDIA: ArMedia[] = [
  {
    title: "เอียงตอบ",
    icon: "↔️",
    bg: "linear-gradient(135deg,#20244a,#5c5ee6)",
    image: "/assets/game-covers/lean-quiz.webp",
    short: "คำถามขึ้นจอ คำตอบ A ซ้าย B ขวา นักเรียนเดินไปยืนฝั่งที่คิดว่าถูก กล้องตัดสินให้ ใช้คำถามจากชุดกิจกรรมของครูได้ทุกวิชา",
    grade: "ป.1–ม.3",
    time: "10–30 นาที",
    status: "เล่นได้แล้ว",
    href: "/media/ar/lean-quiz",
  },
  {
    title: "จับฟองคำตอบ",
    icon: "🫧",
    bg: "linear-gradient(135deg,#20244a,#5c96f6)",
    image: "/assets/game-covers/bubble-pop.webp",
    short: "ฟองคำลอยขึ้นมา นักเรียนเอามือแตะฟองที่ถูก เลือกได้ทั้งเก็บหลายฟองแข่งเวลา และข้อละฟอง ใช้คำของครูเองได้ทุกวิชา",
    grade: "ป.1–ม.3",
    time: "10–30 นาที",
    status: "เล่นได้แล้ว",
    href: "/media/ar/bubble-pop",
  },
  {
    title: "เกม AR ถัดไป",
    icon: "✨",
    bg: "#EEEEFD",
    short: "กำลังพัฒนา เช่น ชูนิ้วนับเลข และแขนวัดมุม",
    grade: "ป.1–ป.6",
    time: "—",
    status: "เร็ว ๆ นี้",
  },
];

/** Playable AR game routes, for the sitemap and header menu. */
export const AR_ROUTES = ["/media/ar", ...AR_MEDIA.flatMap((m) => (m.href ? [m.href] : []))];
