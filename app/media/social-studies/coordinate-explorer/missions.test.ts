import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { VIEWS, pointInPolygons, type LonLat } from "./geo";
import { toCountries, type SeaData } from "./geo-data";
import { CATEGORY_LABEL, MISSIONS } from "./missions";
import type { Category } from "./types";

const countries = toCountries(JSON.parse(fs.readFileSync("public/geo/sea-50m.json", "utf8")) as SeaData);
const R = VIEWS.asean;
const inRegion = ([lon, lat]: LonLat) => lon >= R.west && lon <= R.east && lat >= R.south && lat <= R.north;
const SPEC: Record<Category, number> = { coords: 10, line: 5, direction: 9, place: 12, terrain: 16, disaster: 8 };

describe("MISSIONS", () => {
  it("has 60 missions with spec counts per category", () => {
    expect(MISSIONS).toHaveLength(60);
    for (const [cat, n] of Object.entries(SPEC)) expect(MISSIONS.filter((m) => m.category === cat), cat).toHaveLength(n);
  });
  it("ids unique", () => {
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length);
  });
  it("every coordinate inside region", () => {
    for (const m of MISSIONS) {
      const t = m.target;
      const pts = t.kind === "point" ? [t.at] : t.kind === "zone" ? t.polygons.flat() : [];
      for (const p of pts) expect(inRegion(p), `${m.id} ${p}`).toBe(true);
    }
  });
  it("point targets fall inside their country", () => {
    for (const m of MISSIONS) {
      if (!m.country || m.target.kind !== "point") continue;
      expect(countries[m.country], m.id).toBeDefined();
      expect(pointInPolygons(m.target.at, countries[m.country]), m.id).toBe(true);
    }
  });
  it("line missions target an ISO present in the data, and the line crosses that land", () => {
    for (const m of MISSIONS) {
      if (m.target.kind !== "line") continue;
      const land = countries[m.target.onCountry];
      expect(land, m.id).toBeDefined();
      const { axis, value } = m.target;
      const crosses = land.some((ring) => {
        const vs = ring.map((p) => (axis === "lat" ? p[1] : p[0]));
        return Math.min(...vs) < value && Math.max(...vs) > value;
      });
      expect(crosses, m.id).toBe(true);
      expect(m.hintAt && pointInPolygons(m.hintAt, land), `${m.id} hintAt on land`).toBe(true);
    }
  });
  it("zones have ≥ 3 vertices", () => {
    for (const m of MISSIONS) if (m.target.kind === "zone") for (const r of m.target.polygons) expect(r.length, m.id).toBeGreaterThanOrEqual(3);
  });
  it("knowledge ≤ 120 chars, prompt and source present", () => {
    for (const m of MISSIONS) {
      expect(m.knowledge.length, m.id).toBeLessThanOrEqual(120);
      expect(m.knowledge.length, m.id).toBeGreaterThan(0);
      expect(m.prompt.length, m.id).toBeGreaterThan(0);
      expect(m.source.length, m.id).toBeGreaterThan(0);
    }
  });
  it("coords missions hide the loupe coordinates", () => {
    for (const m of MISSIONS.filter((x) => x.category === "coords")) expect(m.hideCoords, m.id).toBe(true);
  });
  it("at least 12 level-1 missions", () => {
    expect(MISSIONS.filter((m) => m.level === 1).length).toBeGreaterThanOrEqual(12);
  });
  it("labels every category", () => {
    expect(Object.keys(CATEGORY_LABEL).sort()).toEqual(Object.keys(SPEC).sort());
  });
});
