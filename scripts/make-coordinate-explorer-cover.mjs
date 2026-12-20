// Cover (960×540) for /media/social-studies/coordinate-explorer, captured from
// a real round's reveal so the card shows what teachers will get: the map,
// four teams' pins, the answer zone and the score tags.
// Needs the dev server: npm run dev, then node scripts/make-coordinate-explorer-cover.mjs
import { chromium } from "playwright";
import sharp from "sharp";

const URL = process.env.URL || "http://localhost:3000/media/social-studies/coordinate-explorer";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
// A fixed draw, so the cover is the same round every time it is regenerated.
await page.addInitScript(() => {
  let s = Number(globalThis.COVER_SEED ?? 7);
  Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
});
await page.goto(URL, { waitUntil: "networkidle" });
// Only landform missions: their answer zones show best on a small card.
for (const name of [/อ่านพิกัด/, /เส้นสำคัญ/, /ทิศและมาตราส่วน/, /หาสถานที่/, /ภัยพิบัติ/]) {
  await page.getByRole("button", { name }).click();
}
await page.getByRole("button", { name: "เต็มจอ", exact: true }).click();
await page.getByRole("button", { name: "เริ่มเกม", exact: true }).click();
await page.waitForTimeout(400);
await page.keyboard.press("Space");
const map = page.locator('[class*="mapArea"] svg').first();
const box = await map.boundingBox();
for (const [fx, fy] of [[0.36, 0.44], [0.47, 0.52], [0.33, 0.58], [0.55, 0.4]]) {
  await map.click({ position: { x: box.width * fx, y: box.height * fy } });
  await page.getByRole("button", { name: /^ยืนยันหมุด/ }).click();
}
await page.getByRole("button", { name: "เฉลย", exact: true }).click();
await page.waitForTimeout(2400);
const png = await page.locator(".kc-stage").screenshot();
await browser.close();

await sharp(png).resize(960, 540, { fit: "cover" }).webp({ quality: 82 }).toFile("public/assets/game-covers/coordinate-explorer.webp");
console.log("wrote public/assets/game-covers/coordinate-explorer.webp");
