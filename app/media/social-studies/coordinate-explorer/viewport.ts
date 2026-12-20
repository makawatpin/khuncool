/*
 * The visible part of the map and the touch gestures that move it.
 *
 * A viewport is the visible lon/lat box, always at the map box's aspect
 * (degrees wide ÷ degrees tall = pixels wide ÷ pixels tall, since the
 * projection is equirectangular). Pointer positions come in as fractions of
 * the map box, so nothing here knows about pixels or screen size: a resize
 * just re-fits the box, and pins, stored as lon/lat, stay put.
 *
 * One finger always means the pin. Two fingers always mean the map. A second
 * finger arriving mid-drag puts the pin back where it was, so a teacher who
 * starts to pinch never moves a team's pin by accident.
 */

import { xyToLonLat, type Bounds, type LonLat } from "./geo";

export const MIN_SPAN = 4;

const spans = (b: Bounds) => [b.east - b.west, b.north - b.south] as const;

export function fitToAspect(b: Bounds, aspect: number): Bounds {
  let [w, h] = spans(b);
  if (w / h < aspect) w = h * aspect;
  else h = w / aspect;
  const cx = (b.west + b.east) / 2, cy = (b.south + b.north) / 2;
  return { west: cx - w / 2, east: cx + w / 2, south: cy - h / 2, north: cy + h / 2 };
}

/** Keep the box inside the region; a dimension wider than the region centres on it. */
function clampInto(v: Bounds, limits: Bounds): Bounds {
  const [w, h] = spans(v), [lw, lh] = spans(limits);
  let west = v.west, south = v.south;
  if (w >= lw) west = (limits.west + limits.east) / 2 - w / 2;
  else west = Math.min(Math.max(west, limits.west), limits.east - w);
  if (h >= lh) south = (limits.south + limits.north) / 2 - h / 2;
  else south = Math.min(Math.max(south, limits.south), limits.north - h);
  return { west, east: west + w, south, north: south + h };
}

/** `factor` > 1 zooms in. The point under `focus` stays under it. */
export function zoomAt(v: Bounds, focus: LonLat, factor: number, limits: Bounds): Bounds {
  const [w, h] = spans(v);
  const aspect = w / h;
  const [maxW] = spans(fitToAspect(limits, aspect));
  const minW = aspect >= 1 ? MIN_SPAN * aspect : MIN_SPAN;
  const nw = Math.min(maxW, Math.max(minW, w / factor));
  const k = nw / w;
  const west = focus[0] - (focus[0] - v.west) * k;
  const south = focus[1] - (focus[1] - v.south) * k;
  return clampInto({ west, east: west + nw, south, north: south + h * k }, limits);
}

export function panBy(v: Bounds, dLon: number, dLat: number, limits: Bounds): Bounds {
  return clampInto({ west: v.west + dLon, east: v.east + dLon, south: v.south + dLat, north: v.north + dLat }, limits);
}

type Pt = { id: number; xy: [number, number] };

export type GestureState =
  | { mode: "idle" }
  | { mode: "drag"; id: number; xy: [number, number]; before: LonLat | null }
  | { mode: "pinch"; a: Pt; b: Pt; startA: Pt; startB: Pt; startView: Bounds }
  /** After a pinch, ignore remaining fingers until they all lift. */
  | { mode: "wait"; ids: number[] };

export const IDLE: GestureState = { mode: "idle" };

export type GestureEvent = { type: "down" | "move" | "up" | "cancel"; id: number; xy: [number, number] };
export type GestureCtx = { view: Bounds; draft: LonLat | null; limits: Bounds };
/** `draft` undefined = unchanged; `view` undefined = unchanged. */
export type GestureResult = { state: GestureState; draft?: LonLat | null; view?: Bounds };

const toLonLat = (xy: [number, number], v: Bounds) => xyToLonLat(xy[0], xy[1], v, 1, 1);

function pinchView(s: Extract<GestureState, { mode: "pinch" }>, limits: Bounds): Bounds {
  const d0 = Math.hypot(s.startA.xy[0] - s.startB.xy[0], s.startA.xy[1] - s.startB.xy[1]);
  const d1 = Math.hypot(s.a.xy[0] - s.b.xy[0], s.a.xy[1] - s.b.xy[1]);
  const factor = d0 > 0 && d1 > 0 ? d1 / d0 : 1;
  const m0: [number, number] = [(s.startA.xy[0] + s.startB.xy[0]) / 2, (s.startA.xy[1] + s.startB.xy[1]) / 2];
  const m1: [number, number] = [(s.a.xy[0] + s.b.xy[0]) / 2, (s.a.xy[1] + s.b.xy[1]) / 2];
  const anchor = toLonLat(m0, s.startView);
  const zoomed = zoomAt(s.startView, anchor, factor, limits);
  // Slide so the anchor sits under the fingers' current midpoint.
  const now = toLonLat(m1, zoomed);
  return panBy(zoomed, anchor[0] - now[0], anchor[1] - now[1], limits);
}

export function gestureStep(state: GestureState, ev: GestureEvent, ctx: GestureCtx): GestureResult {
  switch (state.mode) {
    case "idle":
      if (ev.type !== "down") return { state };
      return { state: { mode: "drag", id: ev.id, xy: ev.xy, before: ctx.draft }, draft: toLonLat(ev.xy, ctx.view) };

    case "drag":
      if (ev.type === "down" && ev.id !== state.id) {
        const a = { id: state.id, xy: state.xy }, b = { id: ev.id, xy: ev.xy };
        return { state: { mode: "pinch", a, b, startA: a, startB: b, startView: ctx.view }, draft: state.before };
      }
      if (ev.id !== state.id) return { state };
      if (ev.type === "move") return { state: { ...state, xy: ev.xy }, draft: toLonLat(ev.xy, ctx.view) };
      if (ev.type === "up") return { state: IDLE };
      if (ev.type === "cancel") return { state: IDLE, draft: state.before };
      return { state };

    case "pinch": {
      const which = ev.id === state.a.id ? "a" : ev.id === state.b.id ? "b" : null;
      if (!which) return { state };
      if (ev.type === "move") {
        const next = { ...state, [which]: { id: ev.id, xy: ev.xy } };
        return { state: next, view: pinchView(next, ctx.limits) };
      }
      if (ev.type === "up" || ev.type === "cancel") {
        const other = which === "a" ? state.b.id : state.a.id;
        return { state: { mode: "wait", ids: [other] } };
      }
      return { state };
    }

    case "wait": {
      if (ev.type === "down") return { state: { mode: "wait", ids: [...state.ids, ev.id] } };
      if (ev.type === "up" || ev.type === "cancel") {
        const ids = state.ids.filter((i) => i !== ev.id);
        return { state: ids.length ? { mode: "wait", ids } : IDLE };
      }
      return { state };
    }
  }
}
