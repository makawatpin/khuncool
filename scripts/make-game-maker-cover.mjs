// สร้างภาพปก /game-maker (960×540 webp) และ OG image (1200×630 jpg) จาก SVG ด้วย sharp
// แนวภาพ: ดินปั้นนุ่ม ๆ แบบเดียวกับปกเครื่องมืออื่น — กระดานหน้าห้องที่แตกเป็น 4 เกม
// (จับคู่ / ตอบคำถาม / บัตรคำพลิก / เรียงตัวอักษร) โดยมีชุดคำศัพท์ชุดเดียวป้อนเข้าไป
// รัน: node scripts/make-game-maker-cover.mjs
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const W = 960;
const H = 540;

const C = {
  bg1: "#fff1e4",
  bg2: "#fde7d6",
  blob: "#fbd3b4",
  purple: "#7c7ef0",
  purpleDark: "#5c5ee6",
  purpleDeep: "#4a46d6",
  teal: "#3cc7a9",
  tealDark: "#14b79a",
  orange: "#f6a04d",
  orangeDark: "#e8833a",
  cream: "#fffaf3",
  creamShade: "#f1e6d8",
  ink: "#4b4a6b",
  line: "#d9cdea",
  green: "#22c55e",
  red: "#f87171",
};

// การ์ดดินปั้น: เงาด้านล่าง + ตัวการ์ดไล่สี + ไฮไลต์ขอบบน
function clay(x, y, w, h, r, fill, dark, { shadow = 0.18, tilt = 0, hl = 0.35 } = {}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const id = `g${Math.round(x)}_${Math.round(y)}_${fill.slice(1)}`;
  return `
  <g transform="rotate(${tilt} ${cx} ${cy})">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${fill}"/><stop offset="1" stop-color="${dark}"/>
    </linearGradient></defs>
    <rect x="${x + 4}" y="${y + 10}" width="${w}" height="${h}" rx="${r}" fill="#7a4a2a" opacity="${shadow}"/>
    <rect x="${x}" y="${y + 5}" width="${w}" height="${h}" rx="${r}" fill="${dark}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${id})"/>
    <rect x="${x + r * 0.5}" y="${y + 4}" width="${w - r}" height="${Math.max(6, h * 0.14)}" rx="${Math.max(3, h * 0.07)}" fill="#fff" opacity="${hl}"/>
  </g>`;
}

function check(cx, cy, s, color = C.green) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <circle r="16" fill="${color}"/><circle r="16" fill="#fff" opacity=".12" cy="-4"/>
    <path d="M-7 0 L-2 6 L8 -6" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function sparkle(x, y, r, color) {
  return `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z" fill="${color}"/>`;
}

function star(x, y, r, color, rot = 0) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.5 : r;
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<g transform="rotate(${rot} ${x} ${y})">
    <polygon points="${pts.join(" ")}" fill="#7a4a2a" opacity=".12" transform="translate(2 5)"/>
    <polygon points="${pts.join(" ")}" fill="${color}" stroke="${color}" stroke-width="5" stroke-linejoin="round"/>
  </g>`;
}

// เส้นข้อความจำลอง (ไม่มีตัวอักษรจริง ให้ภาพใช้ได้ทุกภาษา)
function bar(x, y, w, color = C.line, h = 10) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${color}"/>`;
}

// ---------- กระดานหน้าห้อง (ฉากหลังของ 4 เกม) ----------
const BX = 250;
const BY = 70;
const BW = 560;
const BH = 360;

// ช่องเกม 2×2 บนกระดาน
const PAD = 26;
const GAP = 18;
const TW = (BW - PAD * 2 - GAP) / 2;
const TH = (BH - PAD * 2 - GAP - 22) / 2;
const tx = (i) => BX + PAD + (i % 2) * (TW + GAP);
const ty = (i) => BY + PAD + 22 + Math.floor(i / 2) * (TH + GAP);

// 1) จับคู่: สองคอลัมน์การ์ด มีเส้นเชื่อมคู่
function matching(x, y) {
  const cw = 70;
  const ch = 26;
  const lx = x + 22;
  const rx = x + TW - 22 - cw;
  const rows = [y + 26, y + 64, y + 102];
  const left = [C.purple, C.teal, C.orange];
  const leftD = [C.purpleDark, C.tealDark, C.orangeDark];
  let s = "";
  s += `<path d="M${lx + cw} ${rows[0] + ch / 2} C ${x + TW / 2} ${rows[0] + ch / 2}, ${x + TW / 2} ${rows[1] + ch / 2}, ${rx} ${rows[1] + ch / 2}" fill="none" stroke="${C.purpleDark}" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9"/>`;
  s += `<path d="M${lx + cw} ${rows[1] + ch / 2} C ${x + TW / 2} ${rows[1] + ch / 2}, ${x + TW / 2} ${rows[0] + ch / 2}, ${rx} ${rows[0] + ch / 2}" fill="none" stroke="${C.tealDark}" stroke-width="4" stroke-linecap="round"/>`;
  rows.forEach((ry, i) => {
    s += clay(lx, ry, cw, ch, 9, left[i], leftD[i], { shadow: 0.12 });
    s += bar(lx + 14, ry + 9, cw - 28, "#ffffff", 8);
    const matched = i === 0;
    s += clay(rx, ry, cw, ch, 9, matched ? "#dcfce7" : C.cream, matched ? "#bbf7d0" : C.creamShade, { shadow: 0.12 });
    s += bar(rx + 14, ry + 9, cw - 28, matched ? "#86efac" : C.line, 8);
  });
  s += check(rx + cw - 2, rows[0] + 2, 0.62);
  return s;
}

// 2) ตอบคำถาม: แถบโจทย์ + ตัวเลือก 2×2 หนึ่งข้อถูก
function quiz(x, y) {
  let s = "";
  s += bar(x + 28, y + 22, TW - 56, C.purpleDark, 12);
  s += bar(x + 58, y + 42, TW - 116, C.line, 9);
  const cw = (TW - 28 * 2 - 12) / 2;
  const ch = 30;
  const cols = [
    [C.cream, C.creamShade, C.line],
    ["#dcfce7", "#bbf7d0", "#86efac"],
    [C.cream, C.creamShade, C.line],
    [C.cream, C.creamShade, C.line],
  ];
  for (let i = 0; i < 4; i++) {
    const cx = x + 28 + (i % 2) * (cw + 12);
    const cy = y + 66 + Math.floor(i / 2) * (ch + 10);
    s += clay(cx, cy, cw, ch, 9, cols[i][0], cols[i][1], { shadow: 0.1 });
    s += `<circle cx="${cx + 16}" cy="${cy + ch / 2}" r="7" fill="${i === 1 ? C.green : C.line}"/>`;
    s += bar(cx + 30, cy + ch / 2 - 4, cw - 44, cols[i][2], 8);
  }
  s += check(x + 28 + cw + 12 + cw - 4, y + 66 + 2, 0.62);
  return s;
}

// 3) บัตรคำพลิก: การ์ดหลักกำลังพลิก + การ์ดซ้อนด้านหลัง
function flashcards(x, y) {
  const cx = x + TW / 2;
  const cy = y + TH / 2 + 4;
  let s = "";
  s += clay(cx - 66, cy - 44, 120, 84, 14, C.teal, C.tealDark, { tilt: -10, shadow: 0.1 });
  s += `<g transform="translate(${cx + 8} ${cy}) skewY(-6) scale(0.82 1)">
    ${clay(-62, -48, 124, 92, 14, C.purple, C.purpleDark, { shadow: 0.14 })}
    ${bar(-38, -12, 76, "#ffffff", 12)}
    ${bar(-26, 10, 52, "#c7c8fb", 9)}
  </g>`;
  // ลูกศรพลิก
  s += `<path d="M${cx + 66} ${cy - 36} q 26 24 4 54" fill="none" stroke="${C.orangeDark}" stroke-width="6" stroke-linecap="round"/>
    <polygon points="${cx + 60},${cy + 20} ${cx + 82},${cy + 20} ${cx + 68},${cy + 36}" fill="${C.orangeDark}"/>`;
  return s;
}

// 4) เรียงตัวอักษร: ช่องว่างด้านบน + ไทล์ตัวอักษรด้านล่าง (ไทล์ใช้รูปทรง ไม่ใช่ตัวอักษรจริง)
function anagram(x, y) {
  let s = "";
  const n = 4;
  const sw = 38;
  const gap = 10;
  const total = n * sw + (n - 1) * gap;
  const sx = x + (TW - total) / 2;
  for (let i = 0; i < n; i++) {
    const filled = i < 2;
    const px = sx + i * (sw + gap);
    if (filled) {
      s += clay(px, y + 22, sw, 40, 9, C.orange, C.orangeDark, { shadow: 0.12 });
      s += `<circle cx="${px + sw / 2}" cy="${y + 42}" r="8" fill="#fff" opacity=".9"/>`;
    } else {
      s += `<rect x="${px}" y="${y + 22}" width="${sw}" height="40" rx="9" fill="none" stroke="${C.line}" stroke-width="3.5" stroke-dasharray="6 6"/>`;
    }
  }
  const tiles = [
    { dx: -70, dy: 0, t: -8, f: C.purple, d: C.purpleDark, glyph: "tri" },
    { dx: -6, dy: 6, t: 6, f: C.teal, d: C.tealDark, glyph: "sq" },
  ];
  tiles.forEach(({ dx, dy, t, f, d, glyph }) => {
    const px = x + TW / 2 + dx;
    const py = y + 84 + dy;
    s += clay(px, py, 44, 44, 10, f, d, { tilt: t, shadow: 0.14 });
    const gx = px + 22;
    const gy = py + 22;
    s +=
      glyph === "tri"
        ? `<polygon transform="rotate(${t} ${gx} ${gy})" points="${gx},${gy - 9} ${gx + 9},${gy + 7} ${gx - 9},${gy + 7}" fill="#fff" opacity=".92"/>`
        : `<rect transform="rotate(${t} ${gx} ${gy})" x="${gx - 8}" y="${gy - 8}" width="16" height="16" rx="3" fill="#fff" opacity=".92"/>`;
  });
  // ไทล์กำลังลอยขึ้นไปเข้าช่อง
  s += `<path d="M${x + TW / 2 + 70} ${y + 118} C ${x + TW / 2 + 80} ${y + 94}, ${x + TW / 2 + 60} ${y + 78}, ${sx + 2 * (sw + gap) + sw / 2} ${y + 70}" fill="none" stroke="${C.purpleDark}" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9"/>`;
  return s;
}

const games = [matching, quiz, flashcards, anagram];
const tileTints = [
  ["#f3f0ff", "#e4defd"],
  ["#eefbf6", "#d3f4ea"],
  ["#fff4e8", "#fde3c8"],
  ["#f3f0ff", "#e4defd"],
];

const board = `
  <!-- ขาตั้งกระดาน -->
  <rect x="${BX + 90}" y="${BY + BH - 10}" width="22" height="90" rx="10" fill="${C.purpleDeep}"/>
  <rect x="${BX + BW - 112}" y="${BY + BH - 10}" width="22" height="90" rx="10" fill="${C.purpleDeep}"/>
  ${clay(BX, BY, BW, BH, 30, C.purple, C.purpleDeep, { shadow: 0.22, hl: 0.3 })}
  <rect x="${BX + 14}" y="${BY + 14}" width="${BW - 28}" height="${BH - 28}" rx="20" fill="${C.cream}"/>
  <rect x="${BX + 14}" y="${BY + BH - 40}" width="${BW - 28}" height="26" rx="13" fill="${C.creamShade}" opacity=".6"/>
  <!-- แถบหัวกระดาน -->
  <circle cx="${BX + 40}" cy="${BY + 34}" r="6" fill="${C.red}"/>
  <circle cx="${BX + 58}" cy="${BY + 34}" r="6" fill="${C.orange}"/>
  <circle cx="${BX + 76}" cy="${BY + 34}" r="6" fill="${C.teal}"/>
  ${games
    .map((g, i) => {
      const [f, d] = tileTints[i];
      return clay(tx(i), ty(i), TW, TH, 18, f, d, { shadow: 0.08, hl: 0.6 }) + g(tx(i), ty(i));
    })
    .join("")}
`;

// ---------- ชุดคำศัพท์ (การ์ดรายการ) ที่ป้อนเข้ากระดาน ----------
function wordList(x, y) {
  let s = clay(x, y, 150, 196, 20, C.cream, C.creamShade, { tilt: -7, shadow: 0.2, hl: 0.7 });
  s += `<g transform="rotate(-7 ${x + 75} ${y + 98})">`;
  s += bar(x + 22, y + 24, 70, C.orangeDark, 12);
  for (let i = 0; i < 5; i++) {
    const ry = y + 56 + i * 26;
    s += bar(x + 22, ry, 42, i % 2 ? C.tealDark : C.purpleDark, 9);
    s += `<rect x="${x + 72}" y="${ry - 2}" width="2.5" height="13" rx="1" fill="${C.line}"/>`;
    s += bar(x + 82, ry, 46, C.line, 9);
  }
  s += `</g>`;
  return s;
}

const arrow = `
  <path d="M232 310 C 222 280, 226 254, 250 236" fill="none" stroke="${C.orangeDark}" stroke-width="7" stroke-linecap="round"/>
  <polygon points="244,224 266,232 248,250" fill="${C.orangeDark}"/>
`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx=".55" cy=".45" r=".55">
      <stop offset="0" stop-color="#fff8ef"/><stop offset="1" stop-color="#fff8ef" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="530" cy="250" r="270" fill="${C.blob}" opacity=".55"/>
  <circle cx="530" cy="250" r="300" fill="url(#glow)"/>
  <circle cx="120" cy="92" r="34" fill="${C.orange}" opacity=".8"/>
  <ellipse cx="530" cy="508" rx="380" ry="26" fill="#e9c9ad" opacity=".55"/>
  ${board}
  ${wordList(64, 266)}
  ${arrow}
  ${star(868, 96, 26, "#fbbf24", 8)}
  ${star(890, 400, 18, C.teal, -12)}
  ${star(214, 68, 15, C.purple, 14)}
  ${sparkle(842, 210, 13, "#fff")}
  ${sparkle(205, 210, 10, "#fff")}
  ${sparkle(904, 300, 9, "#ffffff")}
  <circle cx="858" cy="470" r="16" fill="${C.purple}"/>
  <circle cx="852" cy="464" r="5" fill="#fff" opacity=".35"/>
</svg>`;

await sharp(Buffer.from(svg), { density: 144 })
  .resize(W, H)
  .webp({ quality: 86 })
  .toFile("public/assets/tool-covers/game-maker.webp");
console.log("wrote public/assets/tool-covers/game-maker.webp");

// ภาพแชร์ลิงก์ (Open Graph) 1200×630 JPEG — ภาพเดียวกัน ขยายพื้นหลังด้านข้างให้พอดีสัดส่วน
mkdirSync("public/assets/game-maker", { recursive: true });
const ogScale = 630 / H;
const ogInnerW = Math.round(W * ogScale);
const inner = await sharp(Buffer.from(svg), { density: 144 }).resize(ogInnerW, 630).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: C.bg1 } })
  .composite([
    {
      input: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg2}"/></linearGradient></defs><rect width="1200" height="630" fill="url(#b)"/></svg>`,
      ),
    },
    { input: inner, left: Math.round((1200 - ogInnerW) / 2), top: 0 },
  ])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile("public/assets/game-maker/og.jpg");
console.log("wrote public/assets/game-maker/og.jpg");
