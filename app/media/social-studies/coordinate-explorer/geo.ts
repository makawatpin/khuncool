/*
 * Map maths for the coordinate explorer: pure functions, no React.
 *
 * The map is equirectangular (plate carrée): longitude and latitude map
 * straight onto x and y, so the grid children read coordinates off is a
 * square grid, and the globe intro can unroll onto exactly this plane.
 */

export type LonLat = [lon: number, lat: number];
export type Bounds = { west: number; east: number; south: number; north: number };

export const VIEWS = {
  asean: { west: 88, east: 142, south: -12, north: 30 },
  thailand: { west: 96, east: 107, south: 5, north: 21 },
} satisfies Record<string, Bounds>;

const R = 6371.0088;
const RAD = Math.PI / 180;
export const KM_PER_DEG_LAT = 111.195;

export function haversineKm(a: LonLat, b: LonLat): number {
  const dLat = (b[1] - a[1]) * RAD;
  const dLon = (b[0] - a[0]) * RAD;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

function inRing(p: LonLat, ring: LonLat[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function pointInPolygons(p: LonLat, polys: LonLat[][]): boolean {
  return polys.some((ring) => inRing(p, ring));
}

/** Planar distance on a local equirectangular plane centred on `p`: accurate
 *  to well under 1% at the few-hundred-km scale the rings work at. */
export function distToSegmentKm(p: LonLat, a: LonLat, b: LonLat): number {
  const kx = KM_PER_DEG_LAT * Math.cos(p[1] * RAD);
  const ax = (a[0] - p[0]) * kx, ay = (a[1] - p[1]) * KM_PER_DEG_LAT;
  const bx = (b[0] - p[0]) * kx, by = (b[1] - p[1]) * KM_PER_DEG_LAT;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

export function distToPolygonsKm(p: LonLat, polys: LonLat[][]): number {
  if (pointInPolygons(p, polys)) return 0;
  let best = Infinity;
  for (const ring of polys) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      best = Math.min(best, distToSegmentKm(p, ring[j], ring[i]));
    }
  }
  return best;
}

export function lonLatToXY(p: LonLat, b: Bounds, w: number, h: number): [number, number] {
  return [((p[0] - b.west) / (b.east - b.west)) * w, ((b.north - p[1]) / (b.north - b.south)) * h];
}

export function xyToLonLat(x: number, y: number, b: Bounds, w: number, h: number): LonLat {
  return [b.west + (x / w) * (b.east - b.west), b.north - (y / h) * (b.north - b.south)];
}

/** Closest point of the polygons to `p` (p itself when inside): where the
 *  reveal's distance line ends for zone questions. */
export function nearestOnPolygons(p: LonLat, polys: LonLat[][]): LonLat {
  if (pointInPolygons(p, polys)) return p;
  const kx = Math.cos(p[1] * RAD);
  let best = Infinity;
  let out: LonLat = p;
  for (const ring of polys) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i];
      const dx = (b[0] - a[0]) * kx, dy = b[1] - a[1];
      const len2 = dx * dx + dy * dy;
      const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (((p[0] - a[0]) * kx) * dx + (p[1] - a[1]) * dy) / len2));
      const q: LonLat = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      const d = Math.hypot((q[0] - p[0]) * kx, q[1] - p[1]);
      if (d < best) { best = d; out = q; }
    }
  }
  return out;
}
