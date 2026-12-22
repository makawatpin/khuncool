// Static content for the home page sections.

/** The jobs teachers come for, with the buttons that start each one. The first
 *  tool leads because it is opened most (Google Search Console, 28 days to
 *  10 Nov 2026: duck race 363 clicks, the next tool 17). */
export const TASKS = [
  {
    id: "pick",
    href: "/duck-race",
    title: "สุ่มชื่อ",
    sub: "สุ่มแบบมีลุ้นทั้งห้อง",
    cover: "/assets/tool-covers/duck-race.webp",
    links: [
      { label: "แข่งเป็ด", href: "/duck-race" },
      { label: "วงล้อ", href: "/random-name-picker" },
      { label: "ปีนเขา", href: "/mountain-climb" },
      { label: "ปาโป่ง", href: "/balloon-darts" },
    ],
  },
  {
    id: "group",
    href: "/group-maker",
    title: "แบ่งกลุ่ม",
    sub: "แบ่งเท่ากันในคลิกเดียว",
    cover: "/assets/tool-covers/group-maker.webp",
    links: [
      { label: "แบ่งกลุ่มเลย", href: "/group-maker" },
      { label: "กระดานคะแนนกลุ่ม", href: "/group-scoreboard" },
    ],
  },
  {
    // "/timer#5" opens the timer at 5 minutes; keep to the timer's presets.
    id: "timer",
    href: "/timer#5",
    title: "จับเวลา",
    sub: "เลือกเวลาแล้วกดเริ่ม",
    cover: "/assets/tool-covers/timer.webp",
    links: [
      { label: "1 นาที", href: "/timer#1" },
      { label: "3 นาที", href: "/timer#3" },
      { label: "5 นาที", href: "/timer#5" },
      { label: "10 นาที", href: "/timer#10" },
    ],
  },
  {
    id: "attendance",
    href: "/tools/attendance",
    title: "เช็กชื่อ",
    sub: "มา สาย ลา ขาด รายวัน",
    cover: "/assets/attendance-cover.webp",
    links: [
      { label: "เช็กชื่อวันนี้", href: "/tools/attendance" },
      { label: "บันทึกโฮมรูม", href: "/tools/homeroom" },
    ],
  },
];

export const MORE_TOOLS = [
  { label: "วัดเสียงในห้อง", href: "/classroom-noise-meter" },
  { label: "สุ่มคำถาม", href: "/random-question" },
  { label: "แข่งทีมผ่านด่าน", href: "/team-obby" },
  { label: "ออมเงินนักเรียน", href: "/tools/savings" },
];

export const SUBJECT_LINKS = [
  { label: "ภาษาไทย", href: "/media/thai" },
  { label: "คณิตศาสตร์", href: "/media/mathematics" },
  { label: "วิทยาศาสตร์", href: "/media/science" },
  { label: "ภาษาอังกฤษ", href: "/media/english" },
  { label: "สังคมศึกษา", href: "/media/social-studies" },
  { label: "คอมพิวเตอร์", href: "/media/computer" },
];

export const GAMES = [
  { title: "Vocabulary Arcade", meta: "ภาษาอังกฤษ", cover: "/assets/game-covers/vocabulary-arcade.webp", href: "/media/english/vocabulary-arcade" },
  { title: "Math Adventure", meta: "คณิตศาสตร์", cover: "/assets/game-covers/math-adventure.webp", href: "/media/mathematics/math-adventure" },
  { title: "Phonics Bingo", meta: "ภาษาอังกฤษ", cover: "/assets/game-covers/phonics-bingo.webp", href: "/media/english/phonics-bingo" },
  { title: "เขาวงกตโค้ดดิ้ง", meta: "วิทยาการคำนวณ", cover: "/assets/game-covers/coding-maze.webp", href: "/media/computer/coding-maze" },
  { title: "Science Lab Crisis", meta: "วิทยาศาสตร์", cover: "/assets/game-covers/science-lab-crisis.webp", href: "/media/science/science-lab-crisis" },
  { title: "อาณาจักรภาษาไทย", meta: "ภาษาไทย", cover: "/assets/game-covers/thai-kingdom.webp", href: "/media/thai/thai-kingdom" },
];

export const PRODUCTS = [
  {
    name: "กรอบป้ายติดผนังแม่เหล็ก ไม่ต้องเจาะผนัง มีกาวในตัว",
    rating: "4.9 (320)",
    price: "฿16",
    cover: "/assets/magnet-frame-product.webp",
    href: "https://s.shopee.co.th/7KvhYc7TtI",
  },
  {
    name: "เครื่องเคลือบบัตร A4 พร้อมฟิล์ม 50 แผ่น",
    rating: "4.8 (156)",
    price: "฿469",
    cover: "/assets/laminator-product.jpg",
    href: "https://s.shopee.co.th/9ANLl4nOwr",
  },
  {
    name: "แท่นวางแล็ปท็อป iPad ปรับสูงต่ำ หมุนได้ 360°",
    rating: "5.0 (892)",
    price: "฿399",
    cover: "/assets/laptop-stand-product.webp",
    href: "https://s.shopee.co.th/3Viz1JMJ8g",
  },
  {
    name: "ไมค์ช่วยสอน K500 ลำโพงพกพา สำหรับครู",
    rating: "4.7 (241)",
    price: "฿436",
    cover: "/assets/mic-speaker-product.webp",
    href: "https://s.shopee.co.th/50XmnMcQXy",
  },
  {
    name: "แก้วเก็บความเย็น Bottle Bottle เซรามิก มีหลอด",
    rating: "4.8 (410)",
    price: "฿599",
    cover: "/assets/tumbler-1.webp",
    href: "https://s.shopee.co.th/1gHKqEUGWH",
  },
  {
    name: "แก้วเก็บความเย็น CIVAGO เซรามิก เย็น 24 ชม.",
    rating: "4.9 (275)",
    price: "฿324",
    cover: "/assets/tumbler-2.webp",
    href: "https://s.shopee.co.th/20uBElffiQ",
  },
];
