import { describe, expect, it } from "vitest";
import { VIEWS, lonLatToXY, xyToLonLat, type Bounds, type LonLat } from "./geo";
import { fitToAspect, gestureStep, IDLE, panBy, zoomAt, type GestureState } from "./viewport";

const limits = VIEWS.asean;
const span = (b: Bounds) => [b.east - b.west, b.north - b.south];

describe("viewport", () => {
  it("fitToAspect contains the bounds, keeps the centre and matches the aspect", () => {
    const f = fitToAspect(VIEWS.thailand, 16 / 9);
    expect(f.west).toBeLessThanOrEqual(96); expect(f.east).toBeGreaterThanOrEqual(107);
    expect(f.south).toBeLessThanOrEqual(5); expect(f.north).toBeGreaterThanOrEqual(21);
    expect((f.west + f.east) / 2).toBeCloseTo(101.5); expect((f.south + f.north) / 2).toBeCloseTo(13);
    const [w, h] = span(f); expect(w / h).toBeCloseTo(16 / 9);
  });
  it("zoom keeps focus fixed", () => {
    const v: Bounds = { west: 90, east: 130, south: -5, north: 25 };
    const focus: LonLat = [100, 10];
    const z = zoomAt(v, focus, 2, limits);
    const before = lonLatToXY(focus, v, 400, 300), after = lonLatToXY(focus, z, 400, 300);
    expect(after[0]).toBeCloseTo(before[0]); expect(after[1]).toBeCloseTo(before[1]);
    expect(span(z)[0]).toBeCloseTo(20);
  });
  it("min span 4°", () => {
    const z = zoomAt({ west: 98, east: 104, south: 10, north: 14 }, [101, 12], 10, limits);
    expect(Math.min(...span(z))).toBeCloseTo(4);
  });
  it("cannot zoom out past the region", () => {
    const v = fitToAspect(limits, 4 / 3);
    const z = zoomAt(v, [100, 10], 0.25, limits);
    expect(span(z)[0]).toBeCloseTo(span(v)[0]);
  });
  it("cannot pan outside region", () => {
    const v: Bounds = { west: 120, east: 140, south: 10, north: 25 };
    const p = panBy(v, 30, 30, limits);
    expect(p.east).toBeCloseTo(142); expect(p.north).toBeCloseTo(30);
    expect(span(p)).toEqual(span(v));
  });
  it("pin survives resize", () => {
    const pin: LonLat = [100.5, 13.75];
    const a = fitToAspect(limits, 1024 / 768), b = fitToAspect(limits, 768 / 1024);
    const [x, y] = lonLatToXY(pin, a, 1024, 768);
    const back = xyToLonLat(x, y, a, 1024, 768);
    const [x2, y2] = lonLatToXY(back, b, 768, 1024);
    const again = xyToLonLat(x2, y2, b, 768, 1024);
    expect(again[0]).toBeCloseTo(pin[0], 6); expect(again[1]).toBeCloseTo(pin[1], 6);
  });
});

describe("gestureStep", () => {
  const view: Bounds = { west: 90, east: 130, south: -5, north: 25 };
  const ctx = (draft: LonLat | null) => ({ view, draft, limits });
  const A: LonLat = [100, 10];

  it("one finger places and drags the draft", () => {
    let r = gestureStep(IDLE, { type: "down", id: 1, xy: [0.5, 0.5] }, ctx(null));
    expect(r.draft).toEqual([110, 10]);
    r = gestureStep(r.state, { type: "move", id: 1, xy: [0.25, 0.5] }, ctx(r.draft ?? null));
    expect(r.draft).toEqual([100, 10]);
    r = gestureStep(r.state, { type: "up", id: 1, xy: [0.25, 0.5] }, ctx(A));
    expect(r.state).toEqual(IDLE);
    expect(r.draft).toBeUndefined();
  });
  it("second pointer cancels drag", () => {
    let r = gestureStep(IDLE, { type: "down", id: 1, xy: [0.5, 0.5] }, ctx(A));
    r = gestureStep(r.state, { type: "move", id: 1, xy: [0.6, 0.5] }, ctx(r.draft ?? null));
    r = gestureStep(r.state, { type: "down", id: 2, xy: [0.8, 0.5] }, ctx(r.draft ?? null));
    expect(r.draft).toEqual(A);
    expect(r.state.mode).toBe("pinch");
  });
  it("pinch apart zooms in around the fingers", () => {
    let s: GestureState = gestureStep(IDLE, { type: "down", id: 1, xy: [0.4, 0.5] }, ctx(null)).state;
    s = gestureStep(s, { type: "down", id: 2, xy: [0.6, 0.5] }, ctx(null)).state;
    const r = gestureStep(s, { type: "move", id: 2, xy: [0.8, 0.5] }, ctx(null));
    expect(r.view).toBeDefined();
    expect(span(r.view!)[0]).toBeLessThan(40);
  });
  it("lifting one pinch finger does not start a drag", () => {
    let s: GestureState = gestureStep(IDLE, { type: "down", id: 1, xy: [0.4, 0.5] }, ctx(null)).state;
    s = gestureStep(s, { type: "down", id: 2, xy: [0.6, 0.5] }, ctx(null)).state;
    s = gestureStep(s, { type: "up", id: 2, xy: [0.6, 0.5] }, ctx(null)).state;
    const r = gestureStep(s, { type: "move", id: 1, xy: [0.1, 0.1] }, ctx(A));
    expect(r.draft).toBeUndefined();
    expect(gestureStep(r.state, { type: "up", id: 1, xy: [0.1, 0.1] }, ctx(A)).state).toEqual(IDLE);
  });
  it("cancel during drag restores the draft", () => {
    let r = gestureStep(IDLE, { type: "down", id: 1, xy: [0.5, 0.5] }, ctx(A));
    r = gestureStep(r.state, { type: "cancel", id: 1, xy: [0.5, 0.5] }, ctx(r.draft ?? null));
    expect(r.draft).toEqual(A);
    expect(r.state).toEqual(IDLE);
  });
});
