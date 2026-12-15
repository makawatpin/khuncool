// Cover (960×540) and share image (1200×675) for /team-obby, captured from
// the real 3D course so the cards show exactly what teachers will get.
// Needs the dev server: npm run dev, then node scripts/make-team-obby-cover.mjs
import { chromium } from "playwright";
import sharp from "sharp";

const URL = process.env.URL || "http://localhost:3000/team-obby";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1.6 });
await page.goto(URL, { waitUntil: "networkidle" });
// The title card sits over the course; hide it and show the runners.
await page.addStyleTag({ content: '[class*="TeamObby-module"][class*="cover"]{display:none!important}.duck-race-stage{border-radius:0!important}' });
const stage = page.locator(".duck-race-stage > div").first();
await stage.scrollIntoViewIfNeeded();
await page.waitForTimeout(Number(process.env.WAIT || 2600));
const png = await stage.screenshot();
await browser.close();

await sharp(png).resize(960, 540, { fit: "cover" }).webp({ quality: 82 }).toFile("public/assets/tool-covers/team-obby.webp");
await sharp(png).resize(1200, 675, { fit: "cover" }).webp({ quality: 84 }).toFile("public/assets/team-obby-og.webp");
console.log("wrote team-obby covers");
