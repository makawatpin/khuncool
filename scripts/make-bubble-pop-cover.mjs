// Cover (960×540) for /media/ar/bubble-pop, captured from a real collect round
// a few seconds in, with bubbles on their way up.
// Needs the dev server: npm run dev, then node scripts/make-bubble-pop-cover.mjs
import { chromium } from "playwright";
import sharp from "sharp";

const URL = process.env.URL || "http://localhost:3000/media/ar/bubble-pop";
// PW_CHANNEL=chrome uses the installed Chrome when Playwright's own browser is not downloaded.
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
// A fixed draw, so the cover is the same round every time it is regenerated.
await page.addInitScript(() => {
  let s = 11;
  Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
});
await page.goto(URL, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "เริ่มเกม ▶" }).click();
// The cookie banner can cover the stage bottom; dispatch the click directly.
await page.getByRole("button", { name: "เล่นโดยไม่ใช้กล้อง" }).dispatchEvent("click");
await page.keyboard.press("Space");
await page.waitForTimeout(3000 + 6800);
// The sticky site header and the corner buttons are not part of the picture.
await page.addStyleTag({ content: "body > header, header.sticky, [class*=corner], [class*=manualNote] { visibility: hidden !important }" });
const png = await page.locator(".kc-stage").screenshot();
await browser.close();

await sharp(png).resize(960, 540, { fit: "cover" }).webp({ quality: 82 }).toFile("public/assets/game-covers/bubble-pop.webp");
console.log("wrote public/assets/game-covers/bubble-pop.webp");
