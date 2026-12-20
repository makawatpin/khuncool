import { describe, expect, it } from "vitest";
import { VIEWS, distToPolygonsKm, distToSegmentKm, haversineKm, lonLatToXY, pointInPolygons, xyToLonLat, type LonLat } from "./geo";

const square: LonLat[] = [[100, 10], [102, 10], [102, 12], [100, 12]];

describe("geo", () => {
  it("haversine Bangkok→Hanoi ≈ 990 km", () => {
    expect(haversineKm([100.5018, 13.7563], [105.8342, 21.0278])).toBeCloseTo(990, -1);
  });
  it("one degree of latitude ≈ 111.2 km", () => {
    expect(haversineKm([100, 0], [100, 1])).toBeCloseTo(111.2, 0);
  });
  it("point in polygon", () => {
    expect(pointInPolygons([101, 11], [square])).toBe(true);
    expect(pointInPolygons([103, 11], [square])).toBe(false);
  });
  it("point in any of several polygons", () => {
    const far: LonLat[] = [[120, 0], [121, 0], [121, 1], [120, 1]];
    expect(pointInPolygons([120.5, 0.5], [square, far])).toBe(true);
  });
  it("distance to polygon is 0 inside and edge distance outside", () => {
    expect(distToPolygonsKm([101, 11], [square])).toBe(0);
    expect(distToPolygonsKm([103, 11], [square])).toBeCloseTo(haversineKm([103, 11], [102, 11]), -1);
  });
  it("distance to segment measures to the nearest point, not an end", () => {
    expect(distToSegmentKm([101, 11], [100, 10], [102, 10])).toBeCloseTo(111.2, 0);
  });
  it("xy round-trips", () => {
    const [x, y] = lonLatToXY([100.5, 13.75], VIEWS.asean, 1080, 840);
    const [lon, lat] = xyToLonLat(x, y, VIEWS.asean, 1080, 840);
    expect(lon).toBeCloseTo(100.5, 6);
    expect(lat).toBeCloseTo(13.75, 6);
  });
  it("north is up", () => {
    expect(lonLatToXY([100, 20], VIEWS.asean, 100, 100)[1]).toBeLessThan(lonLatToXY([100, 0], VIEWS.asean, 100, 100)[1]);
  });
});

import { nearestOnPolygons } from "./geo";
describe("nearestOnPolygons", () => {
  const sq: LonLat[] = [[100, 10], [102, 10], [102, 12], [100, 12]];
  it("returns the point itself when inside", () => {
    expect(nearestOnPolygons([101, 11], [sq])).toEqual([101, 11]);
  });
  it("returns the closest edge point when outside", () => {
    const [lon, lat] = nearestOnPolygons([104, 11], [sq]);
    expect(lon).toBeCloseTo(102, 6);
    expect(lat).toBeCloseTo(11, 2);
  });
});
