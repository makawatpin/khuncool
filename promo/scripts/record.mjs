// Films shots of the live site for the promo, in a headless Chrome at real
// desktop (1920x1080 @2x) or phone (iPhone 13 @3x) size, after pressing the
// page's own "เต็มจอ" button — the same pixels a fullscreen desktop recording
// would show, without taking over the user's screen.
//
// Frames come from Chrome's screencast (lossless-ish JPEGs with timestamps),
// then ffmpeg turns them into constant-30fps H.264 in public/footage/<shot>.mp4.
//
//   node scripts/record.mjs                 all shots
//   SHOTS=d-duck,m-duck node scripts/record.mjs
//
// Playwright is resolved from the site's node_modules (run with NODE_PATH set
// to ../node_modules, as the npm script does).

import { chromium, devices } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.BASE ?? "https://khuncool.com";
const OUT = path.resolve("public/footage");
fs.mkdirSync(OUT, { recursive: true });

// Headless Chrome sizes a fullscreen element to the *window*, and screencast
// frames come out at window pixels. So each device gets its own browser whose
// window (in physical pixels, with the scale factor forced) matches the
// viewport — otherwise fullscreen shrinks to the default 800x600 window.
// Scale factors are a frame-rate trade-off. Measured on the duck race with
// the GPU on: 1x ≈ 47 fps, 1.5x (2880x1620) ≈ 35 fps; 2x without GPU ≈ 6 fps.
// 1.5x stays above 30 fps and leaves room to zoom in. DSF env overrides.
const DSF_DESKTOP = Number(process.env.DSF ?? 1.5);
const DSF_MOBILE = Number(process.env.DSF_MOBILE ?? 2);
const DESKTOP = {
  launch: [`--window-size=${1920 * DSF_DESKTOP},${1080 * DSF_DESKTOP}`, `--force-device-scale-factor=${DSF_DESKTOP}`],
  context: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DSF_DESKTOP },
};
const MOBILE = {
  launch: [`--window-size=${390 * DSF_MOBILE},${844 * DSF_MOBILE}`, `--force-device-scale-factor=${DSF_MOBILE}`],
  context: {
    // iPhone 13/14-sized screen with no browser UI (Playwright's preset is 390x664).
    viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 },
    deviceScaleFactor: DSF_MOBILE, isMobile: true, hasTouch: true,
    userAgent: devices["iPhone 13"].userAgent,
  },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Eased, frame-by-frame scroll (mouse.wheel jumps in one step, which films as a cut).
const smoothScroll = (page, dy, ms) =>
  page.evaluate(([dy, ms]) => new Promise((done) => {
    const y0 = scrollY, t0 = performance.now();
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      scrollTo(0, y0 + dy * ease(t));
      t < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  }), [dy, ms]);
const btn = (page, name) => page.getByRole("button", { name }).first();
async function fullscreen(page) {
  await btn(page, /เต็มจอ|^⛶$/).click();
  // With an iPhone user agent some stages use a CSS fullscreen fallback (iOS
  // Safari has no Fullscreen API), so a missing fullscreenElement is fine.
  await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 2500 }).catch(() => {});
  await wait(900);
}

// ── Duck race helpers ──
// Sets a React-controlled <input type=range> (fill() can't): native setter + input event.
const setRange = (page, selector, value) =>
  page.evaluate(([sel, v]) => {
    const el = document.querySelector(sel);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, [selector, value]);
const TRACK_RANGE = 'input[type=range][min="1"][max="5"]';
const STUDENTS = ["น้องใบเตย", "น้องภูมิ", "น้องมายด์", "น้องต้นกล้า", "น้องแพรวา", "น้องกัปตัน", "น้องข้าวหอม", "น้องไอซ์", "น้องปุยฝ้าย", "น้องธันวา"];
/** Race until the winner card shows, then hold on it. */
async function raceToResult(p, hold = 3000) {
  await btn(p, /ปล่อยเป็ดแข่ง/).click();
  await p.getByText("เป็ดที่ชนะคือ").waitFor({ state: "visible", timeout: 60_000 });
  await wait(hold);
}
/** Scrolls the duck race app to the top of the screen (track + controls in view). */
async function showDuckShell(p) {
  await p.evaluate(() => {
    const el = document.querySelector(".duck-race-shell");
    if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - 8);
  });
  await wait(600);
}
// The ⚙️ toggle's label text is hidden on phones, so find it by its open state.
async function hideDuckSettings(p) {
  const gear = p.locator('button[aria-expanded="true"]').first();
  if (await gear.isVisible().catch(() => false)) { await gear.click({ timeout: 5000 }).catch(() => {}); await wait(600); }
}
async function rollNumbers(p, from, to, typeDelay = 90) {
  await btn(p, /สุ่มเลขที่/).click();
  await wait(500);
  for (const [label, v] of [["เลขที่แรก", from], ["เลขที่สุดท้าย", to]]) {
    const box = p.getByLabel(label);
    await box.click({ clickCount: 3 });
    await box.pressSequentially(String(v), { delay: typeDelay });
    await wait(250);
  }
  await wait(400);
  await btn(p, /^ใช้เลขที่/).click();
}

// ── Krathong designer helpers (/media/social-studies/krathong-designer) ──
const KD_URL = "/media/social-studies/krathong-designer";
const pick = (p, name) => p.getByRole("radio", { name, exact: true }).first().click();
const kdNext = (p) => btn(p, /ถัดไป/).click();
// The krathong every shot builds: banana base in a lotus shape, pink lotus
// petals, pearl beads, a pink bud on top, roses and marigolds alternating,
// a yellow candle. Steps run in order; `until` stops before that step number.
const KD_STEPS = [
  async (p) => { await pick(p, "หยวกกล้วย"); await pick(p, "กลีบบัว"); },
  async (p) => { await pick(p, "กลีบบัวชมพู"); await pick(p, "มุกขาว"); },
  async (p) => { await pick(p, "บัวตูมชมพู"); },
  async (p) => { await pick(p, "กุหลาบ"); await btn(p, "ใส่ทุกช่อง").click(); await pick(p, "ดาวเรือง"); await btn(p, "เว้นช่อง").click(); },
  async (p) => { await pick(p, "เทียนเหลือง"); await btn(p, "🔥 จุดเทียน").click(); },
  async (p) => { await pick(p, "ขอให้เรียนเก่ง"); await p.getByPlaceholder("เช่น ต้นกล้า").fill("ต้นกล้า"); },
];
async function kdBuild(p, until) {
  for (let i = 0; i < until - 1; i++) {
    await KD_STEPS[i](p);
    await wait(300);
    if (i < until - 2) { await kdNext(p); await wait(500); }
  }
  if (until > 1) { await kdNext(p); await wait(1200); } // land on step `until`, thumbnails drawn
}
async function kdFloat(p) {
  await btn(p, "🪷 ลอยกระทง").click();
}

// Each shot: setup runs before filming starts; film runs while recording.
const SHOTS = {
  // ─── Krathong designer video ───
  // Step 1: flip through the four base materials, then the shapes.
  "kd-base": {
    device: DESKTOP, url: KD_URL,
    setup: async (p) => { await fullscreen(p); await wait(1500); },
    film: async (p) => {
      await wait(700);
      for (const m of ["ขนมปัง", "กะลามะพร้าว", "ใบบัว", "หยวกกล้วย"]) { await pick(p, m); await wait(1300); }
      for (const s of ["กลีบบัว", "หัวใจ"]) { await pick(p, s); await wait(1300); }
      await wait(500);
    },
  },
  // Steps 2–4: petals, beads, top, flowers.
  "kd-decor": {
    device: DESKTOP, url: KD_URL,
    setup: async (p) => { await fullscreen(p); await pick(p, "กลีบบัว"); await kdNext(p); await wait(1500); },
    film: async (p) => {
      await wait(600);
      for (const x of ["ใบตองพับกุหลาบ", "กลีบบัวชมพู", "มุกขาว"]) { await pick(p, x); await wait(1200); }
      await kdNext(p); await wait(1200);
      for (const x of ["บัวบาน", "พุ่มดาวเรือง", "บัวตูมชมพู"]) { await pick(p, x); await wait(1200); }
      await kdNext(p); await wait(1200);
      await pick(p, "กุหลาบ"); await wait(300); await btn(p, "ใส่ทุกช่อง").click(); await wait(1300);
      await pick(p, "ดาวเรือง"); await wait(300); await btn(p, "เว้นช่อง").click(); await wait(1800);
    },
  },
  "m-kd-decor": {
    device: MOBILE, url: KD_URL,
    setup: async (p) => { await fullscreen(p); await kdBuild(p, 4); },
    film: async (p) => {
      await wait(600);
      await pick(p, "กุหลาบ"); await wait(300); await btn(p, "ใส่ทุกช่อง").click(); await wait(1300);
      await pick(p, "ดาวเรือง"); await wait(300); await btn(p, "เว้นช่อง").click(); await wait(1300);
      await pick(p, "ลีลาวดี"); await wait(300); await btn(p, "เว้นช่อง").click(); await wait(1800);
    },
  },
  // Steps 5–6 and the float: candle colour, light it, wish, name, float, river.
  "kd-float": {
    device: DESKTOP, url: KD_URL,
    setup: async (p) => { await fullscreen(p); await kdBuild(p, 5); },
    film: async (p) => {
      await wait(600);
      await pick(p, "เทียนชมพู"); await wait(700); await pick(p, "เทียนเหลือง"); await wait(700);
      await btn(p, "🔥 จุดเทียน").click(); await wait(1500);
      await kdNext(p); await wait(1000);
      await pick(p, "ขอให้เรียนเก่ง"); await wait(500);
      await p.getByPlaceholder("เช่น ต้นกล้า").pressSequentially("ต้นกล้า", { delay: 90 }); await wait(600);
      await kdFloat(p); await wait(10000);
    },
  },
  "m-kd-float": {
    device: MOBILE, url: KD_URL,
    setup: async (p) => { await fullscreen(p); await kdBuild(p, 6); await KD_STEPS[5](p); await wait(500); },
    film: async (p) => { await wait(600); await kdFloat(p); await wait(10000); },
  },
  // Save dialog: the poster, then the 10-second video being made.
  "kd-save": {
    device: DESKTOP, url: KD_URL,
    setup: async (p) => { await fullscreen(p); await kdBuild(p, 6); await KD_STEPS[5](p); await kdFloat(p); await wait(5000); },
    film: async (p) => {
      await wait(800);
      await btn(p, /บันทึกผลงาน/).click(); await wait(2500);
      await btn(p, /สร้างวิดีโอ/).click(); await wait(5000);
    },
  },
  "m-kd-save": {
    device: MOBILE, url: KD_URL,
    setup: async (p) => { await fullscreen(p); await kdBuild(p, 6); await KD_STEPS[5](p); await kdFloat(p); await wait(5000); },
    film: async (p) => {
      await wait(800);
      await btn(p, /บันทึกผลงาน/).click(); await wait(2500);
      await btn(p, /สร้างวิดีโอ/).click(); await wait(5000);
    },
  },

  // ─── Duck race video ───
  "dr-type": {
    device: DESKTOP, url: "/duck-race",
    setup: fullscreen,
    film: async (p) => {
      await wait(600);
      const box = p.getByPlaceholder(/เพิ่มชื่อ/);
      for (const name of STUDENTS.slice(0, 3)) {
        await box.click();
        await box.pressSequentially(name, { delay: 70 });
        await wait(150);
        await box.press("Enter");
        await wait(500);
      }
      await wait(1200);
    },
  },
  "dr-bulk": {
    device: DESKTOP, url: "/duck-race",
    setup: fullscreen,
    film: async (p) => {
      await wait(500);
      await btn(p, /วางหลายชื่อ/).click();
      await wait(600);
      const area = p.getByPlaceholder(/วางรายชื่อ/);
      await area.click();
      await p.keyboard.press("Control+A"); // the box opens pre-filled with the current names
      await p.keyboard.insertText(STUDENTS.join("\n")); // a paste, all at once
      await wait(1000);
      await btn(p, /ใช้รายชื่อนี้/).click();
      await wait(2500);
    },
  },
  "dr-roll": {
    device: DESKTOP, url: "/duck-race",
    setup: fullscreen,
    film: async (p) => { await wait(500); await rollNumbers(p, 1, 40); await wait(2800); },
  },
  // 40 numbered ducks on the shortest track, through countdown, race and winner card.
  "dr-race40": {
    device: DESKTOP, url: "/duck-race",
    setup: async (p) => {
      await rollNumbers(p, 1, 40, 0);
      await setRange(p, TRACK_RANGE, 1);
      await wait(300);
      await btn(p, /ซ่อนตั้งค่า/).click();
      await fullscreen(p);
    },
    film: async (p) => { await wait(500); await raceToResult(p, 3500); },
  },
  // Named ducks, so the podium shows student names.
  "dr-race": {
    device: DESKTOP, url: "/duck-race",
    setup: async (p) => {
      await btn(p, /วางหลายชื่อ/).click();
      await p.getByPlaceholder(/วางรายชื่อ/).fill(STUDENTS.slice(0, 8).join("\n"));
      await btn(p, /ใช้รายชื่อนี้/).click();
      await setRange(p, TRACK_RANGE, 1);
      await wait(300);
      await btn(p, /ซ่อนตั้งค่า/).click();
      await fullscreen(p);
    },
    film: async (p) => { await wait(500); await raceToResult(p, 3500); },
  },
  "m-dr-race": {
    device: MOBILE, url: "/duck-race",
    setup: async (p) => {
      await setRange(p, TRACK_RANGE, 1);
      await fullscreen(p);
      await hideDuckSettings(p);
    },
    film: async (p) => { await wait(500); await raceToResult(p, 3000); },
  },
  // Phone layout, NOT fullscreen: track on top, settings panel right under it,
  // both legible. (In fullscreen the site's panel text turns white on white —
  // globals.css gives .duck-race-controls `color:white` — so it can't be filmed there.)
  "m-dr-type": {
    device: MOBILE, url: "/duck-race",
    setup: showDuckShell,
    film: async (p) => {
      await wait(500);
      const box = p.getByPlaceholder(/เพิ่มชื่อ/);
      for (const name of STUDENTS.slice(0, 3)) {
        await box.click();
        await box.pressSequentially(name, { delay: 70 });
        await wait(150);
        await box.press("Enter");
        await wait(450);
      }
      await btn(p, /วางหลายชื่อ/).click();
      await wait(500);
      await p.getByPlaceholder(/วางรายชื่อ/).click();
      await p.keyboard.press("Control+A"); // the box opens pre-filled with the current names
      await p.keyboard.insertText(STUDENTS.join("\n"));
      await wait(900);
      await btn(p, /ใช้รายชื่อนี้/).click();
      await wait(1800);
    },
  },
  "m-dr-roll": {
    device: MOBILE, url: "/duck-race",
    setup: showDuckShell,
    film: async (p) => { await wait(500); await rollNumbers(p, 1, 40); await wait(2800); },
  },

  // ─── Overview promo ───
  "d-home": {
    device: DESKTOP, url: "/",
    film: async (p) => { await wait(1200); await smoothScroll(p, 1300, 4000); await wait(800); },
  },
  "d-media": {
    device: DESKTOP, url: "/media",
    film: async (p) => { await wait(600); await smoothScroll(p, 1100, 3200); await wait(600); },
  },
  "d-duck": {
    device: DESKTOP, url: "/duck-race",
    setup: async (p) => { await btn(p, /ซ่อนตั้งค่า/).click(); await wait(500); await fullscreen(p); },
    film: async (p) => { await wait(800); await btn(p, /ปล่อยเป็ดแข่ง/).click(); await wait(15000); },
  },
  "d-groups": {
    device: DESKTOP, url: "/group-maker",
    setup: fullscreen,
    film: async (p) => { await wait(700); await btn(p, /สุ่มแบ่งกลุ่ม/).click(); await wait(4500); },
  },
  "d-timer": {
    device: DESKTOP, url: "/timer",
    setup: async (p) => { await fullscreen(p); await btn(p, /^1 นาที$/).click(); },
    film: async (p) => { await wait(600); await btn(p, /เริ่มจับเวลา/).click(); await wait(4500); },
  },
  "d-noise": {
    device: DESKTOP, url: "/classroom-noise-meter",
    setup: fullscreen,
    film: async (p) => { await wait(600); await btn(p, /เริ่มวัดเสียง/).click(); await wait(5000); },
  },
  // Noise meter promo (nm-): the fake mic goes quiet -> just right -> too loud, so the
  // meter walks through its faces and the red "over the limit" alarm.
  "nm-desktop": {
    device: DESKTOP, url: "/classroom-noise-meter", audio: "noise-demo",
    setup: fullscreen,
    film: async (p) => { await wait(600); await btn(p, /เริ่มวัดเสียง/).click(); await wait(14000); },
  },
  "nm-phone": {
    device: MOBILE, url: "/classroom-noise-meter", audio: "noise-demo",
    setup: fullscreen,
    film: async (p) => { await wait(600); await btn(p, /เริ่มวัดเสียง/).click(); await wait(14000); },
  },
  // Daily records promo (dc-): the pages start with a sample class of 8 (ป.5/2), so the
  // demo data is only what the UI itself does: tap "all done", then ✗ one student.
  "m-dc-tooth": {
    device: MOBILE, url: "/tools/toothbrushing",
    setup: fullscreen,
    film: async (p) => {
      await wait(900); await btn(p, /แปรงครบทุกคน/).click();
      await wait(1500); await p.getByRole("button", { name: /^ไม่แปรง$/ }).nth(2).click(); await wait(1800);
    },
  },
  "m-dc-milk": {
    device: MOBILE, url: "/tools/milk",
    setup: fullscreen,
    film: async (p) => {
      await wait(900); await btn(p, /ดื่มครบทุกคน/).click();
      await wait(1500); await p.getByRole("button", { name: /^ไม่ดื่ม$/ }).nth(3).click(); await wait(1800);
    },
  },
  "m-dc-save": {
    device: MOBILE, url: "/tools/savings",
    setup: fullscreen,
    film: async (p) => {
      await wait(900); await btn(p, /^\+20$/).click();
      await wait(800); await btn(p, /ฝากทุกคน/).click(); await wait(2600);
    },
  },
  "d-dc-tooth": {
    device: DESKTOP, url: "/tools/toothbrushing",
    setup: fullscreen,
    film: async (p) => {
      await wait(900); await btn(p, /แปรงครบทุกคน/).click();
      await wait(1400); await p.getByRole("button", { name: /^ไม่แปรง$/ }).nth(2).click(); await wait(1800);
    },
  },
  // A month of records built through the UI (back a school day, "all done", ✗ one student now
  // and then), then the monthly table; the seeding happens before the camera rolls.
  "d-dc-month": {
    device: DESKTOP, url: "/tools/toothbrushing",
    setup: async (p) => {
      await btn(p, /แปรงครบทุกคน/).click(); await wait(250);
      for (let i = 0; i < 12; i++) {
        await btn(p, "วันก่อนหน้า").click(); await wait(250);
        await btn(p, /ครบทุกคน/).click(); await wait(250);
        if (i % 3 === 1) { await p.getByRole("button", { name: /^ไม่แปรง$/ }).nth(i % 6).click(); await wait(250); }
      }
      await p.getByRole("tab", { name: /ตารางรายเดือน/ }).click(); await wait(600);
      await fullscreen(p);
    },
    film: async (p) => { await wait(1000); await smoothScroll(p, 500, 3000); await wait(1200); },
  },
  // Gift exchange promo (gx-): type the class in, spin for the starter, then open every
  // box in turn until the closing chain shows. Long takes; scenes cut what they need.
  "gx-d": {
    device: DESKTOP, url: "/gift-exchange",
    setup: fullscreen,
    film: (p) => giftRun(p, 8),
  },
  "gx-m": {
    device: MOBILE, url: "/gift-exchange",
    setup: fullscreen,
    film: (p) => giftRun(p, 4),
  },
  "d-typing": {
    device: DESKTOP, url: "/media/computer/typing-defense",
    setup: fullscreen,
    film: async (p) => { await wait(1800); await btn(p, /เริ่มฝึกพิมพ์/).click(); await wait(4500); },
  },
  "d-bomb": {
    device: DESKTOP, url: "/media/mathematics/math-bomb-defusal",
    setup: fullscreen,
    film: async (p) => { await wait(1800); await btn(p, /ตั้งค่าภารกิจ/).click(); await wait(4000); },
  },
  "d-santa": {
    device: DESKTOP, url: "/media/english/santa-sleigh",
    setup: fullscreen,
    film: async (p) => { await wait(1800); await btn(p, /ออกเดินทาง/).click(); await wait(5000); },
  },
  // Santa's Sleigh promo (ss-): a whole round, the first house with one wrong try.
  "ss-d": {
    device: DESKTOP, url: "/media/english/santa-sleigh",
    setup: fullscreen,
    film: (p) => santaRun(p, 6),
  },
  "ss-m": {
    device: MOBILE, url: "/media/english/santa-sleigh",
    setup: fullscreen,
    film: (p) => santaRun(p, 4),
  },
  "d-vocab": {
    device: DESKTOP, url: "/media/english/vocabulary-arcade",
    setup: fullscreen,
    film: async (p) => { await wait(1800); await btn(p, /เลือกหมวดคำศัพท์/).click(); await wait(4000); },
  },
  "d-density": {
    device: DESKTOP, url: "/media/science/density-lab",
    setup: fullscreen,
    film: async (p) => { await wait(1800); await btn(p, /เริ่มการทดลอง/).click(); await wait(4000); },
  },
  "d-thai": {
    device: DESKTOP, url: "/media/thai/thai-kingdom",
    setup: fullscreen,
    film: async (p) => { await wait(1500); await btn(p, /ฝึกทำ/).hover(); await wait(1200); await btn(p, /รถไฟเก็บคำ/).hover(); await wait(1500); },
  },
  "d-attendance": {
    device: DESKTOP, url: "/tools/attendance",
    setup: fullscreen,
    film: async (p) => {
      await wait(700);
      const come = p.getByRole("button", { name: /^มา$/ });
      const n = await come.count();
      for (let i = 0; i < n; i++) { await come.nth(i).click(); await wait(i === 2 ? 250 : 330); }
      await wait(1500);
    },
  },
  "m-home": {
    device: MOBILE, url: "/",
    film: async (p) => { await wait(1500); await smoothScroll(p, 1500, 4500); await wait(800); },
  },
  "m-duck": {
    device: MOBILE, url: "/duck-race",
    // On a phone the settings panel overlays the track; its toggle is the ⚙ button.
    setup: async (p) => {
      await fullscreen(p);
      const gear = btn(p, /ซ่อนตั้งค่า|ตั้งค่า|⚙/);
      if (await gear.isVisible().catch(() => false)) { await gear.click({ timeout: 5000 }).catch(() => {}); await wait(600); }
    },
    film: async (p) => { await wait(800); await btn(p, /ปล่อยเป็ดแข่ง/).click(); await wait(12000); },
  },
  "m-santa": {
    device: MOBILE, url: "/media/english/santa-sleigh",
    setup: fullscreen,
    film: async (p) => { await wait(1800); await btn(p, /ออกเดินทาง/).click(); await wait(4500); },
  },
  "m-attendance": {
    device: MOBILE, url: "/tools/attendance",
    setup: fullscreen,
    film: async (p) => {
      await wait(700);
      const come = p.getByRole("button", { name: /^มา$/ });
      const n = await come.count();
      for (let i = 0; i < n; i++) {
        await come.nth(i).scrollIntoViewIfNeeded();
        await come.nth(i).click();
        await wait(330);
      }
      await wait(1500);
    },
  },
  "m-timer": {
    device: MOBILE, url: "/timer",
    setup: async (p) => { await fullscreen(p); await btn(p, /^1 นาที$/).click(); },
    film: async (p) => { await wait(600); await btn(p, /เริ่มจับเวลา/).click(); await wait(4000); },
  },
};

/**
 * Plays Santa's Sleigh houses: reads the child's wish from the status line ("เด็กอยากได้ kite (ว่าว)"),
 * picks that gift (the first house gets one wrong try first, for the "try again" shake), and waits for
 * the next house. After the last one the summary screen is held for a few seconds.
 */
async function santaRun(p, houses, { menuMs = 1800, pickCatalogue = null } = {}) {
  await wait(menuMs);
  if (pickCatalogue) { await btn(p, pickCatalogue).click(); await wait(900); }
  await btn(p, /ออกเดินทาง/).click();
  const status = p.locator('[role="status"]').first();
  for (let i = 1; i <= houses; i++) {
    await p.waitForFunction((n) => document.querySelector('[role="status"]')?.textContent?.includes(`บ้านที่ ${n}`), i, { timeout: 20000 });
    await wait(1700); // let the sleigh and the wish bubble arrive
    const word = ((await status.textContent()) ?? "").match(/เด็กอยากได้\s+(.+?)\s*\(/)?.[1]?.trim();
    const gifts = p.getByRole("button", { name: /^ของขวัญ \d+: / });
    if (i === 1) {
      const names = await gifts.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
      const wrong = names.findIndex((n) => !n.endsWith(`: ${word}`));
      if (wrong >= 0) { await gifts.nth(wrong).click({ force: true }); await wait(1400); }
    }
    await p.getByRole("button", { name: new RegExp(`^ของขวัญ \\d+: ${word}$`) }).click({ force: true });
    await wait(i === houses ? 1500 : 1800);
  }
  await wait(4500);
}

const GIFT_NAMES = ["ต้น", "ฝน", "บี", "มายด์", "แพรว", "กัปตัน", "ข้าวหอม", "ไอซ์"];
/** Types the roster, starts, rides the starter slot, then opens `boxes` gift boxes in a row. */
async function giftRun(p, boxes) {
  await wait(700);
  await p.locator("textarea").first().pressSequentially(GIFT_NAMES.join("\n"), { delay: 45 });
  await wait(900);
  await btn(p, /เริ่มจับฉลาก/).click();
  await btn(p, /ไปที่กล่องของขวัญ/).click({ timeout: 15000 });
  for (let i = 0; i < boxes; i++) {
    await wait(1300);
    await btn(p, /เปิดกล่องของขวัญของ/).click();
    await wait(2600);
    const next = p.getByRole("button", { name: /^ต่อไป/ });
    if (i < boxes - 1 && (await next.count())) await next.first().click();
  }
  await wait(2500);
  await btn(p, /ดูวงทั้งห้อง/).click({ timeout: 8000 }).catch(() => {});
  await wait(7000);
}

// Headless Chrome otherwise renders on the CPU (SwiftShader); the real GPU
// keeps canvas/WebGL games smooth while filming. GPU=0 turns this off.
const GPU_ARGS = ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"];
const browsers = new Map();
// Optional fake microphone: a shot with `audio: "noise-demo"` hears the wav
// built by `fakeMic` (Chrome plays it as the microphone from the moment the
// page opens the mic), so the noise meter can go quiet -> loud on camera.
async function browserFor(device, audio) {
  const key = `${device.launch[0]}|${audio ?? ""}`;
  if (!browsers.has(key)) {
    const mic = audio ? [`--use-file-for-fake-audio-capture=${fakeMic(audio)}%noloop`] : [];
    browsers.set(key, await chromium.launch({
      args: [...device.launch, ...(process.env.GPU === "0" ? [] : GPU_ARGS), "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required", ...mic],
    }));
  }
  return browsers.get(key);
}

/**
 * Builds a mono 48 kHz wav of white noise whose loudness steps up on a schedule.
 * The meter reads level = rms * 260, and white noise of amplitude a has
 * rms = a / sqrt 3: a 0.05 -> level ~7 (quiet), 0.23 -> ~35 (just right),
 * 0.5 -> ~75 (too loud; the site's limit is 40).
 */
function fakeMic(name) {
  const plans = {
    // [seconds, amplitude] from the moment the mic opens
    "noise-demo": [[1.2, 0.05], [2.4, 0.23], [6.5, 0.5], [6, 0.05]],
  };
  const plan = plans[name];
  const file = path.join(os.tmpdir(), `fake-mic-${name}.wav`);
  const inputs = plan.flatMap(([d, a]) => ["-f", "lavfi", "-t", String(d), "-i", `anoisesrc=r=48000:a=${a}:c=white`]);
  const cat = plan.map((_, i) => `[${i}:a]`).join("") + `concat=n=${plan.length}:v=0:a=1`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", cat, "-ac", "1", "-ar", "48000", file]);
  return file.replaceAll("\\", "/");
}

async function film(name, shot) {
  const browser = await browserFor(shot.device, shot.audio);
  const ctx = await browser.newContext({ ...shot.device.context, locale: "th-TH", permissions: ["microphone"] });
  // Essential-cookies-only, so the consent banner never appears on camera.
  await ctx.addInitScript(() => { try { localStorage.setItem("khuncool.cookieConsent", "essential"); } catch {} });
  const page = await ctx.newPage();
  await page.goto(BASE + shot.url, { waitUntil: "networkidle", timeout: 60_000 });
  await wait(1200);
  if (shot.setup) await shot.setup(page);

  const { viewport, deviceScaleFactor } = shot.device.context;
  const vw = viewport.width * deviceScaleFactor;
  const vh = viewport.height * deviceScaleFactor;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `shot-${name}-`));
  const frames = [];
  const cdp = await ctx.newCDPSession(page);
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    const file = path.join(dir, `${String(frames.length).padStart(5, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    frames.push({ file, t: metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: vw, maxHeight: vh, everyNthFrame: 1 });
  await wait(300);
  await shot.film(page);
  const end = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await ctx.close();

  if (frames.length < 2) throw new Error(`only ${frames.length} frames captured`);
  // Variable-rate frames -> concat list with per-frame durations -> CFR 30fps.
  const list = frames.map((f, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].t : Math.max(end, f.t + 0.04);
    return `file '${f.file.replaceAll("\\", "/")}'\nduration ${(next - f.t).toFixed(4)}`;
  });
  list.push(`file '${frames.at(-1).file.replaceAll("\\", "/")}'`);
  const listFile = path.join(dir, "list.txt");
  fs.writeFileSync(listFile, list.join("\n"));
  const out = path.join(OUT, `${name}.mp4`);
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile,
    "-vf", `fps=30,scale=${vw}:${vh}:flags=lanczos,format=yuv420p`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-movflags", "+faststart", out,
  ]);
  const span = frames.at(-1).t - frames[0].t;
  console.log(`${name}: ${frames.length} frames over ${span.toFixed(1)}s (~${(frames.length / span).toFixed(0)} fps captured) -> ${path.relative(process.cwd(), out)}`);
  fs.rmSync(dir, { recursive: true, force: true });
}

const wanted = process.env.SHOTS ? process.env.SHOTS.split(",") : Object.keys(SHOTS);
let failed = 0;
for (const name of wanted) {
  if (!SHOTS[name]) { console.log(`unknown shot ${name}`); failed++; continue; }
  try { await film(name, SHOTS[name]); }
  catch (e) { failed++; console.log(`FAILED ${name}: ${e.message.split("\n").slice(0, 6).join(" / ")}`); }
}
for (const b of browsers.values()) await b.close();
process.exit(failed ? 1 : 0);
