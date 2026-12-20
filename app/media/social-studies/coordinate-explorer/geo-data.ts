/*
 * Shapes of the files in public/geo/, built by scripts/build-geo.mjs.
 */
import type { LonLat } from "./geo";
import type { Countries } from "./types";

export type CountryShape = { iso: string; nameTh: string; label: LonLat | null; polygons: LonLat[][] };
export type SeaData = { countries: CountryShape[] };
export type LandData = { polygons: LonLat[][] };
export type RiverData = { rivers: { name: string; lines: LonLat[][] }[] };
export type GeoBundle = { sea: SeaData; land: LandData; rivers: RiverData; countries: Countries };

/** The 11 ASEAN members: drawn at full strength, everyone else faded. */
export const ASEAN = new Set(["THA", "MMR", "LAO", "KHM", "VNM", "MYS", "SGP", "IDN", "BRN", "PHL", "TLS"]);

export const RELIEF_URL = "/geo/relief.webp";
/** What relief.webp covers; must match RELIEF in scripts/build-geo.mjs. */
export const RELIEF_BOUNDS = { west: 70, east: 160, south: -30, north: 45 };

export function toCountries(sea: SeaData): Countries {
  return Object.fromEntries(sea.countries.map((c) => [c.iso, c.polygons]));
}

export async function loadGeo(): Promise<GeoBundle> {
  const get = async <T,>(f: string): Promise<T> => {
    const r = await fetch(`/geo/${f}`);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.json() as Promise<T>;
  };
  const [sea, land, rivers] = await Promise.all([get<SeaData>("sea-50m.json"), get<LandData>("land-110m.json"), get<RiverData>("rivers-50m.json")]);
  return { sea, land, rivers, countries: toCountries(sea) };
}
