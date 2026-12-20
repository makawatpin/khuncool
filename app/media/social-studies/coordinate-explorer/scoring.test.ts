import { describe, expect, it } from "vitest";
import { haversineKm, type LonLat } from "./geo";
import { DEFAULT_RINGS, POINTS, ringMedal, scorePin } from "./scoring";
import type { Mission } from "./types";

const base = { id: "t", category: "place", level: 1, prompt: "", knowledge: "", source: "" } as const;
const square: LonLat[] = [[100, 10], [102, 10], [102, 12], [100, 12]];
const bkk: LonLat = [100.5018, 13.7563];

describe("ringMedal", () => {
  it("counts the boundary as inside", () => {
    expect(ringMedal(100, [100, 300, 600])).toBe("gold");
    expect(ringMedal(100.1, [100, 300, 600])).toBe("silver");
    expect(ringMedal(600, [100, 300, 600])).toBe("bronze");
    expect(ringMedal(601, [100, 300, 600])).toBe("none");
  });
  it("uses the spec's defaults and points", () => {
    expect(DEFAULT_RINGS).toEqual({ asean: [100, 300, 600], thailand: [30, 80, 150] });
    expect(POINTS).toEqual({ gold: 100, silver: 70, bronze: 40, none: 10 });
  });
});

describe("scorePin", () => {
  it("point target on the Thailand view: 50 km is silver", () => {
    const m: Mission = { ...base, view: "thailand", target: { kind: "point", at: bkk } };
    const pin: LonLat = [bkk[0], bkk[1] + 50 / 111.195];
    const s = scorePin(m, pin, {});
    expect(s.km).toBeCloseTo(haversineKm(bkk, pin), 3);
    expect(s).toMatchObject({ medal: "silver", points: 70 });
  });
  it("mission rings override the defaults", () => {
    const m: Mission = { ...base, view: "asean", rings: [10, 20, 30], target: { kind: "point", at: bkk } };
    expect(scorePin(m, [bkk[0], bkk[1] + 0.5], {}).medal).toBe("none");
  });
  it("zone target: inside is gold at 0 km", () => {
    const m: Mission = { ...base, view: "asean", target: { kind: "zone", polygons: [square] } };
    expect(scorePin(m, [101, 11], {})).toEqual({ km: 0, medal: "gold", points: 100 });
  });
  it("zone target: outside is measured from the edge", () => {
    const m: Mission = { ...base, view: "asean", target: { kind: "zone", polygons: [square] } };
    expect(scorePin(m, [104, 11], {}).medal).toBe("silver");
  });
  const land = { IDN: [[[99, -1], [103, -1], [103, 1], [99, 1]] as LonLat[]] };
  const line: Mission = { ...base, category: "line", view: "asean", target: { kind: "line", axis: "lat", value: 0, onCountry: "IDN" } };
  it("line target off land scores the consolation 10", () => {
    expect(scorePin(line, [110, 0.2], land)).toMatchObject({ medal: "none", points: 10 });
  });
  it("line target on land is scored by distance from the line", () => {
    expect(scorePin(line, [101, 0.5], land)).toMatchObject({ medal: "gold", points: 100 });
    expect(scorePin(line, [101, 0.5], land).km).toBeCloseTo(55.6, 0);
  });
  it("longitude line is measured east–west, shrinking with latitude", () => {
    const lon: Mission = { ...line, target: { kind: "line", axis: "lon", value: 100, onCountry: "IDN" } };
    const s = scorePin(lon, [100.5, 0.5], land);
    expect(s.km).toBeCloseTo(55.6, 0);
    expect(s.medal).toBe("gold");
  });
  it("line target whose country is missing from the data is not a crash", () => {
    expect(scorePin(line, [101, 0.5], {}).points).toBe(10);
  });
});
