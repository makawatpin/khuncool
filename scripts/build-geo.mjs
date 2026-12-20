// Builds the coordinate-explorer map data from Natural Earth (public domain).
// Run once; the outputs in public/geo/ are committed, so the game never
// fetches anything from outside the site.
//
//   node scripts/build-geo.mjs <folder with the Natural Earth downloads>
//
// The folder needs ne_50m_admin_0_countries.geojson, ne_110m_land.geojson,
// ne_50m_rivers_lake_centerlines.geojson and sr/SR_50M.tif (SR_50M.zip unzipped).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = process.argv[2];
if (!SRC) throw new Error("usage: node scripts/build-geo.mjs <natural-earth-folder>");
const OUT = "public/geo";
fs.mkdirSync(OUT, { recursive: true });

// Must match VIEWS.asean in app/media/social-studies/coordinate-explorer/geo.ts.
const REGION = { west: 88, east: 142, south: -12, north: 30 };
// Must match RELIEF_BOUNDS in geo-data.ts. Wider than the region: a view fitted
// to a wide or tall box shows past the region's edges, and bare sea there would
// read as missing data.
const RELIEF = { west: 70, east: 160, south: -30, north: 45 };
const MARGIN = 2;

const TH = {
  THA: "ไทย", MMR: "เมียนมา", LAO: "ลาว", KHM: "กัมพูชา", VNM: "เวียดนาม", MYS: "มาเลเซีย",
  SGP: "สิงคโปร์", IDN: "อินโดนีเซีย", BRN: "บรูไน", PHL: "ฟิลิปปินส์", TLS: "ติมอร์-เลสเต",
  CHN: "จีน", IND: "อินเดีย", BGD: "บังกลาเทศ", BTN: "ภูฏาน", NPL: "เนปาล", TWN: "ไต้หวัน",
  AUS: "ออสเตรเลีย", PNG: "ปาปัวนิวกินี", JPN: "ญี่ปุ่น", PLW: "ปาเลา",
};

// Hand-placed label points: a centroid lands in the sea for island nations.
const LABEL = {
  THA: [101.0, 15.6], MMR: [96.0, 21.5], LAO: [102.6, 19.6], KHM: [104.9, 12.7], VNM: [106.3, 15.6],
  MYS: [102.2, 4.2], SGP: [103.8, 1.35], IDN: [113.8, -1.0], BRN: [114.7, 4.5], PHL: [122.0, 12.5],
  TLS: [125.9, -8.8], CHN: [108.0, 26.5], IND: [91.5, 25.0], BGD: [90.3, 23.7], TWN: [121.0, 23.7],
  AUS: [133.0, -10.5], PNG: [140.5, -5.5],
};

const read = (f) => JSON.parse(fs.readFileSync(path.join(SRC, f), "utf8"));
const r3 = (n) => Math.round(n * 1000) / 1000;

function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-12;
    let best = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > best) { best = d; idx = i; }
    }
    if (best > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A closed ring starts and ends on the same point, which gives Douglas–Peucker
 *  a zero-length baseline: split it at the point farthest from the start. */
function simplifyRing(pts, tol) {
  let far = 0, best = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > best) { best = d; far = i; }
  }
  if (far === 0) return pts;
  const a = simplify(pts.slice(0, far + 1), tol), b = simplify(pts.slice(far), tol);
  return [...a, ...b.slice(1)];
}

function bbox(pts) {
  let w = Infinity, e = -Infinity, s = Infinity, n = -Infinity;
  for (const [x, y] of pts) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
  return { w, e, s, n };
}
const meetsRegion = (b) => b.e >= REGION.west - MARGIN && b.w <= REGION.east + MARGIN && b.n >= REGION.south - MARGIN && b.s <= REGION.north + MARGIN;

function outerRings(geom) {
  if (geom.type === "Polygon") return [geom.coordinates[0]];
  if (geom.type === "MultiPolygon") return geom.coordinates.map((p) => p[0]);
  return [];
}
function lines(geom) {
  if (geom.type === "LineString") return [geom.coordinates];
  if (geom.type === "MultiLineString") return geom.coordinates;
  return [];
}

function ring(pts, tol, regionOnly) {
  if (regionOnly && !meetsRegion(bbox(pts))) return null;
  const s = simplifyRing(pts, tol);
  if (s.length < 4) return null;
  return s.map(([x, y]) => [r3(x), r3(y)]);
}

// Countries
const countries = [];
for (const f of read("ne_50m_admin_0_countries.geojson").features) {
  const iso = f.properties.ADM0_A3;
  const polygons = outerRings(f.geometry).map((p) => ring(p, 0.02, true)).filter(Boolean);
  if (!polygons.length) continue;
  countries.push({ iso, nameTh: TH[iso] ?? f.properties.NAME, label: LABEL[iso] ?? null, polygons });
}
fs.writeFileSync(path.join(OUT, "sea-50m.json"), JSON.stringify({ countries }));

// World land for the globe
const land = read("ne_110m_land.geojson").features.flatMap((f) => outerRings(f.geometry).map((p) => ring(p, 0.15, false)).filter(Boolean));
fs.writeFileSync(path.join(OUT, "land-110m.json"), JSON.stringify({ polygons: land }));

// Major rivers crossing the region
const byName = new Map();
for (const f of read("ne_50m_rivers_lake_centerlines.geojson").features) {
  if (f.properties.featurecla !== "River" || f.properties.scalerank > 6) continue;
  const name = f.properties.name_en || f.properties.name;
  if (!name) continue;
  const ls = lines(f.geometry).map((l) => (meetsRegion(bbox(l)) ? simplify(l, 0.02).map(([x, y]) => [r3(x), r3(y)]) : null)).filter((l) => l && l.length > 1);
  if (ls.length) byName.set(name, [...(byName.get(name) ?? []), ...ls]);
}
// Natural Earth 1:50m has no Chao Phraya, Ping or Nan, which the Thai terrain
// questions need. Drawn through the riverside towns they pass (approximate,
// a context line only; never scored against).
const THAI_RIVERS = {
  "Chao Phraya": [[[100.12, 15.7], [100.12, 15.18], [100.45, 14.59], [100.57, 14.35], [100.5, 13.86], [100.49, 13.75], [100.58, 13.53]]],
  Ping: [[[98.98, 18.79], [99.13, 16.88], [99.52, 16.48], [100.12, 15.7]]],
  Nan: [[[100.77, 18.78], [100.1, 17.62], [100.26, 16.82], [100.12, 15.7]]],
};
for (const [name, ls] of Object.entries(THAI_RIVERS)) byName.set(name, ls);
const rivers = [...byName].map(([name, lines]) => ({ name, lines }));
fs.writeFileSync(path.join(OUT, "rivers-50m.json"), JSON.stringify({ rivers }));

// Shaded relief cropped to RELIEF (the raster is global equirectangular).
const tif = path.join(SRC, "sr", "SR_50M.tif");
const meta = await sharp(tif).metadata();
const px = (lon) => Math.round(((lon + 180) / 360) * meta.width);
const py = (lat) => Math.round(((90 - lat) / 180) * meta.height);
await sharp(tif, { limitInputPixels: false })
  .extract({ left: px(RELIEF.west), top: py(RELIEF.north), width: px(RELIEF.east) - px(RELIEF.west), height: py(RELIEF.south) - py(RELIEF.north) })
  .resize({ width: 2400 })
  .webp({ quality: 62 })
  .toFile(path.join(OUT, "relief.webp"));

for (const f of ["sea-50m.json", "land-110m.json", "rivers-50m.json", "relief.webp"]) {
  console.log(f.padEnd(18), (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(1), "KB");
}
console.log(countries.length, "countries,", land.length, "land rings,", rivers.length, "rivers");
