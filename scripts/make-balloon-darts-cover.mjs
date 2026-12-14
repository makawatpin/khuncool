// Cover (960×540) and share image (1200×675) for /balloon-darts, captured
// from the real 3D booth so the cards show exactly what teachers will get.
// Needs the dev server: npm run dev, then node scripts/make-balloon-darts-cover.mjs
import { chromium } from "playwright";
import sharp from "sharp";

const URL = process.env.URL || "http://localhost:3000/balloon-darts";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1.6 });
await page.goto(URL, { waitUntil: "networkidle" });
await page.addStyleTag({ content: ".darts-chip,.darts-hint,.darts-hand{display:none!important}.duck-race-stage{border-radius:0!important}" });
await page.waitForTimeout(4000);
const stage = page.locator(".darts-stage");
await stage.scrollIntoViewIfNeeded();
const png = await stage.screenshot();
await browser.close();

await sharp(png).resize(960, 540, { fit: "cover" }).webp({ quality: 82 }).toFile("public/assets/tool-covers/balloon-darts.webp");
await sharp(png).resize(1200, 675, { fit: "cover" }).webp({ quality: 84 }).toFile("public/assets/balloon-darts-og.webp");
console.log("wrote balloon-darts covers");
