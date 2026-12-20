/*
 * The satellite card's hint: a circle the answer is somewhere inside. It is
 * deliberately not centred on the answer, or the card would give it away.
 */
import { KM_PER_DEG_LAT, VIEWS, type LonLat } from "./geo";
import { DEFAULT_RINGS } from "./scoring";
import type { Mission } from "./types";

/** A representative point of the answer: the point, a zone's vertex average, or a line's `hintAt`. */
export function answerPoint(m: Mission): LonLat {
  const t = m.target;
  if (t.kind === "point") return t.at;
  if (t.kind === "zone") {
    const ring = t.polygons[0];
    return [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
  }
  if (m.hintAt) return m.hintAt;
  const v = VIEWS[m.view];
  return t.axis === "lat" ? [(v.west + v.east) / 2, t.value] : [t.value, (v.south + v.north) / 2];
}

export function satelliteHint(m: Mission, rng: () => number): { center: LonLat; km: number } {
  const km = (m.rings ?? DEFAULT_RINGS[m.view])[2] * 1.5;
  const [lon, lat] = answerPoint(m);
  const off = km * (0.15 + 0.35 * rng());
  const a = rng() * Math.PI * 2;
  const dLat = (off * Math.cos(a)) / KM_PER_DEG_LAT;
  const dLon = (off * Math.sin(a)) / (KM_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180));
  return { center: [lon + dLon, lat + dLat], km };
}
