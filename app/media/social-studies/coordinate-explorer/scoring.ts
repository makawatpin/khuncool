import { KM_PER_DEG_LAT, distToPolygonsKm, haversineKm, pointInPolygons, type LonLat } from "./geo";
import type { Countries, Medal, Mission, PinScore, ViewId } from "./types";

/** Gold, silver, bronze radii in km. Thailand questions are finer-grained. */
export const DEFAULT_RINGS: Record<ViewId, [number, number, number]> = {
  asean: [100, 300, 600],
  thailand: [30, 80, 150],
};

/** A pin that misses every ring still earns 10: the team took part. */
export const POINTS: Record<Medal, number> = { gold: 100, silver: 70, bronze: 40, none: 10 };

export function ringMedal(km: number, rings: [number, number, number]): Medal {
  if (km <= rings[0]) return "gold";
  if (km <= rings[1]) return "silver";
  if (km <= rings[2]) return "bronze";
  return "none";
}

export function scorePin(m: Mission, pin: LonLat, countries: Countries): PinScore {
  const rings = m.rings ?? DEFAULT_RINGS[m.view];
  const t = m.target;
  let km: number;
  if (t.kind === "point") km = haversineKm(pin, t.at);
  else if (t.kind === "zone") km = distToPolygonsKm(pin, t.polygons);
  else {
    km = t.axis === "lat"
      ? Math.abs(pin[1] - t.value) * KM_PER_DEG_LAT
      : Math.abs(pin[0] - t.value) * KM_PER_DEG_LAT * Math.cos((pin[1] * Math.PI) / 180);
    const land = countries[t.onCountry];
    if (!land || !pointInPolygons(pin, land)) return { km, medal: "none", points: POINTS.none };
  }
  const medal = ringMedal(km, rings);
  return { km, medal, points: POINTS[medal] };
}
