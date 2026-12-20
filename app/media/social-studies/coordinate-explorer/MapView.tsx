"use client";

/*
 * The flat map: an SVG whose geography is drawn once in degrees (x = lon,
 * y = −lat) inside a group scaled to the visible box, so zooming only
 * changes one transform. Pins, rings and labels are drawn in pixels on top,
 * so they stay the same size at every zoom.
 *
 * Input follows viewport.ts: one finger is the pin, two fingers move the
 * map. While a finger drags the pin a loupe floats above it, so the finger
 * never hides the spot being chosen.
 */

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { KM_PER_DEG_LAT, VIEWS, haversineKm, lonLatToXY, nearestOnPolygons, type Bounds, type LonLat } from "./geo";
import { ASEAN, RELIEF_BOUNDS, RELIEF_URL, type GeoBundle } from "./geo-data";
import { DEFAULT_RINGS } from "./scoring";
import type { Mission, PinScore } from "./types";
import { IDLE, fitToAspect, gestureStep, zoomAt, type GestureState } from "./viewport";
import styles from "./MapView.module.css";
import { TAG_H, TAG_W, layoutTags } from "./tags";

export type RevealPin = { at: LonLat; color: string; mark: string; score: PinScore; satellite: boolean };

type Props = {
  geo: GeoBundle;
  viewport: Bounds;
  onViewport(v: Bounds): void;
  showLabels: boolean;
  showRelief: boolean;
  canPlace: boolean;
  draft: LonLat | null;
  draftColor: string;
  draftMark: string;
  onDraft(p: LonLat): void;
  placedCount: number;
  reveal: null | { mission: Mission; pins: RevealPin[] };
  /** Satellite card: a circle the answer lies inside (see hint.ts). */
  satelliteHint: { center: LonLat; km: number; color: string } | null;
  showCoordsInLoupe: boolean;
  /** Called with the measured aspect so the parent can fit views to it. */
  onAspect(aspect: number): void;
};

const LOUPE_R = 46;
const LOUPE_LIFT = 96;
const LOUPE_ZOOM = 2.6;
const NICE_KM = [20, 50, 100, 200, 300, 500, 1000];

const ringPath = (ring: LonLat[]) => "M" + ring.map(([x, y]) => `${x} ${-y}`).join("L") + "Z";
const linePath = (line: LonLat[]) => "M" + line.map(([x, y]) => `${x} ${-y}`).join("L");

export const fmtLat = (lat: number, digits = 0) =>
  Math.abs(lat) < 0.5 / 10 ** digits ? "0°" : `${Math.abs(lat).toFixed(digits)}°${lat > 0 ? "N" : "S"}`;
export const fmtLon = (lon: number, digits = 0) => `${Math.abs(lon).toFixed(digits)}°${lon >= 0 ? "E" : "W"}`;

/** Geography in degrees: drawn once per data load, reused by the loupe. */
const Geography = memo(function Geography({ geo, showRelief }: { geo: GeoBundle; showRelief: boolean }) {
  const region = VIEWS.asean;
  return (
    <g>
      <rect x={region.west - 40} y={-region.north - 40} width={region.east - region.west + 80} height={region.north - region.south + 80} className={styles.sea} />
      {showRelief && (
        <image href={RELIEF_URL} x={RELIEF_BOUNDS.west} y={-RELIEF_BOUNDS.north} width={RELIEF_BOUNDS.east - RELIEF_BOUNDS.west} height={RELIEF_BOUNDS.north - RELIEF_BOUNDS.south} preserveAspectRatio="none" className={styles.relief} />
      )}
      {geo.sea.countries.map((c) => (
        <path
          key={c.iso}
          d={c.polygons.map(ringPath).join("")}
          className={`${styles.land} ${ASEAN.has(c.iso) ? "" : styles.landFaded} ${showRelief ? styles.landOverRelief : ""}`}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {geo.rivers.rivers.map((r) => (
        <path key={r.name} d={r.lines.map(linePath).join("")} className={styles.river} vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  );
});

export default function MapView(props: Props) {
  const { geo, viewport, onViewport, canPlace, draft, onDraft, reveal, onAspect } = props;
  const boxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const gesture = useRef<GestureState>(IDLE);
  const [dragAt, setDragAt] = useState<[number, number] | null>(null);
  const latest = useRef({ viewport, draft, canPlace });
  useLayoutEffect(() => {
    latest.current = { viewport, draft, canPlace };
  });

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width > 0 && height > 0) {
        setSize({ w: width, h: height });
        onAspect(width / height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [onAspect]);

  const { w, h } = size;
  const sx = w / (viewport.east - viewport.west);
  const sy = h / (viewport.north - viewport.south);
  const toXY = useCallback((p: LonLat) => lonLatToXY(p, viewport, w, h), [viewport, w, h]);
  const geoTransform = `scale(${sx} ${sy}) translate(${-viewport.west} ${viewport.north})`;

  const frac = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = svgRef.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };

  const feed = (type: "down" | "move" | "up" | "cancel", e: React.PointerEvent) => {
    const xy = frac(e);
    const { viewport: view, draft: d, canPlace: place } = latest.current;
    const r = gestureStep(gesture.current, { type, id: e.pointerId, xy }, { view, draft: d, limits: VIEWS.asean });
    gesture.current = r.state;
    if (r.view) onViewport(r.view);
    if (place && r.draft !== undefined && r.draft !== null) onDraft(r.draft);
    setDragAt(place && r.state.mode === "drag" ? [xy[0] * w, xy[1] * h] : null);
  };

  // Wheel zoom for mouse users; React's onWheel is passive and cannot stop page scroll.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const v = latest.current.viewport;
      const focus: LonLat = [
        v.west + ((e.clientX - r.left) / r.width) * (v.east - v.west),
        v.north - ((e.clientY - r.top) / r.height) * (v.north - v.south),
      ];
      onViewport(zoomAt(v, focus, e.deltaY < 0 ? 1.2 : 1 / 1.2, VIEWS.asean));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [onViewport]);

  // Grid: 5° steps, 1° when zoomed into Thailand-sized views.
  const lonSpan = viewport.east - viewport.west;
  const step = lonSpan < 15 ? 1 : 5;
  const grid = useMemo(() => {
    const lons: number[] = [], lats: number[] = [];
    for (let x = Math.ceil(viewport.west / step) * step; x <= viewport.east; x += step) lons.push(x);
    for (let y = Math.ceil(viewport.south / step) * step; y <= viewport.north; y += step) lats.push(y);
    return { lons, lats };
  }, [viewport, step]);

  // Scale bar: the largest round distance that fits in ~22% of the width.
  const midLat = (viewport.north + viewport.south) / 2;
  const kmAcross = haversineKm([viewport.west, midLat], [viewport.east, midLat]);
  const barKm = [...NICE_KM].reverse().find((k) => k <= kmAcross * 0.22) ?? NICE_KM[0];
  const barPx = (barKm / kmAcross) * w;

  const answer = reveal ? answerShape(reveal.mission) : null;

  if (!w || !h) return <div ref={boxRef} className={styles.box} />;

  return (
    <div ref={boxRef} className={styles.box}>
      <svg
        ref={svgRef}
        className={`${styles.svg} ${canPlace ? styles.placing : ""}`}
        viewBox={`0 0 ${w} ${h}`}
        role="application"
        aria-label={canPlace ? "แผนที่ แตะเพื่อปักหมุด ลากเพื่อขยับ ใช้สองนิ้วเพื่อซูม" : "แผนที่"}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          feed("down", e);
        }}
        onPointerMove={(e) => gesture.current.mode !== "idle" && feed("move", e)}
        onPointerUp={(e) => feed("up", e)}
        onPointerCancel={(e) => feed("cancel", e)}
      >
        <defs>
          <clipPath id="ce-loupe">
            <circle cx={dragAt?.[0] ?? 0} cy={(dragAt?.[1] ?? 0) - LOUPE_LIFT} r={LOUPE_R} />
          </clipPath>
          {answer?.kind === "line" && (
            <clipPath id="ce-line-land">
              <path d={(geo.countries[answer.onCountry] ?? []).map(ringPath).join("")} transform={geoTransform} />
            </clipPath>
          )}
        </defs>

        <g id="ce-geo" transform={geoTransform}>
          <Geography geo={geo} showRelief={props.showRelief} />
        </g>

        <g aria-hidden="true" className={styles.grid}>
          {grid.lons.map((x) => {
            const [px] = toXY([x, 0]);
            return <line key={`x${x}`} x1={px} x2={px} y1={0} y2={h} />;
          })}
          {grid.lats.map((y) => {
            const [, py] = toXY([0, y]);
            return <line key={`y${y}`} x1={0} x2={w} y1={py} y2={py} className={y === 0 ? styles.equator : ""} />;
          })}
        </g>
        <g aria-hidden="true" className={styles.gridLabels}>
          {grid.lons.map((x) => {
            const [px] = toXY([x, 0]);
            return px > 40 && px < w - 40 ? <text key={`lx${x}`} x={px} y={h - 8} textAnchor="middle">{fmtLon(x)}</text> : null;
          })}
          {grid.lats.map((y) => {
            const [, py] = toXY([0, y]);
            return py > 20 && py < h - 30 ? <text key={`ly${y}`} x={8} y={py - 5} className={y === 0 ? styles.equatorLabel : ""}>{y === 0 ? "0° เส้นศูนย์สูตร" : fmtLat(y)}</text> : null;
          })}
        </g>

        {props.satelliteHint && (() => {
          const { center, km, color } = props.satelliteHint;
          const [x, y] = toXY(center);
          const cos = Math.cos((center[1] * Math.PI) / 180);
          const ry = (km / KM_PER_DEG_LAT) * sy;
          return (
            <g aria-hidden="true">
              <ellipse cx={x} cy={y} rx={(km / (KM_PER_DEG_LAT * cos)) * sx} ry={ry} className={styles.hint} style={{ stroke: color }} />
              <text x={x} y={y - ry - 8 < 20 ? y + ry + 22 : y - ry - 8} textAnchor="middle" className={styles.hintText}>🛰️ คำตอบอยู่ในวงนี้</text>
            </g>
          );
        })()}

        {props.showLabels && (
          <g aria-hidden="true" className={styles.labels}>
            {geo.sea.countries.filter((c) => c.label && ASEAN.has(c.iso)).map((c) => {
              const [x, y] = toXY(c.label as LonLat);
              return x > 0 && x < w && y > 0 && y < h ? <text key={c.iso} x={x} y={y} textAnchor="middle">{c.nameTh}</text> : null;
            })}
          </g>
        )}

        <g aria-hidden="true" className={styles.compass} transform={`translate(${w - 34} 34)`}>
          <circle r={20} />
          <path d="M0 -14 L6 4 L0 0 L-6 4 Z" />
          <text y={15} textAnchor="middle">N</text>
        </g>
        <g aria-hidden="true" className={styles.scale} transform={`translate(${w - barPx - 18} ${h - 22})`}>
          <rect width={barPx} height={6} />
          <rect width={barPx / 2} height={6} className={styles.scaleHalf} />
          <text x={barPx / 2} y={-6} textAnchor="middle">{barKm} กม.</text>
        </g>

        {reveal && answer && <Answer answer={answer} mission={reveal.mission} toXY={toXY} sx={sx} sy={sy} geoTransform={geoTransform} w={w} h={h} />}
        {reveal && answer && (() => {
          const tags = layoutTags(reveal.pins.map((p) => toXY(p.at)));
          return reveal.pins.map((p, i) => <RevealedPin key={i} pin={p} i={i} answer={answer} toXY={toXY} tag={tags[i]} />);
        })()}

        {draft && !reveal && <Pin at={toXY(draft)} color={props.draftColor} mark={props.draftMark} />}

        {dragAt && draft && (
          <g aria-hidden="true" className={styles.loupe}>
            <g clipPath="url(#ce-loupe)">
              <rect x={dragAt[0] - LOUPE_R} y={dragAt[1] - LOUPE_LIFT - LOUPE_R} width={LOUPE_R * 2} height={LOUPE_R * 2} className={styles.sea} />
              <use
                href="#ce-geo"
                transform={`translate(${dragAt[0]} ${dragAt[1] - LOUPE_LIFT}) scale(${LOUPE_ZOOM}) translate(${-dragAt[0]} ${-dragAt[1]})`}
              />
            </g>
            <circle cx={dragAt[0]} cy={dragAt[1] - LOUPE_LIFT} r={LOUPE_R} className={styles.loupeRing} />
            <path
              d={`M${dragAt[0] - 12} ${dragAt[1] - LOUPE_LIFT}h24M${dragAt[0]} ${dragAt[1] - LOUPE_LIFT - 12}v24`}
              className={styles.crosshair}
              style={{ stroke: props.draftColor }}
            />
            {props.showCoordsInLoupe && (
              <text x={dragAt[0]} y={dragAt[1] - LOUPE_LIFT + LOUPE_R + 18} textAnchor="middle" className={styles.loupeText}>
                {fmtLat(draft[1], 1)} {fmtLon(draft[0], 1)}
              </text>
            )}
          </g>
        )}
      </svg>
      {!reveal && props.placedCount > 0 && <div className={styles.placedChip}>ปักแล้ว {props.placedCount} ทีม · หมุดซ่อนไว้จนเฉลย</div>}
    </div>
  );
}

function Pin({ at, color, mark, className }: { at: [number, number]; color: string; mark: string; className?: string }) {
  return (
    // CSS animations set `transform`, which would replace the translate
    // attribute, so the animated class sits on an inner group.
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <g className={`${styles.pin} ${className ?? ""}`}>
        <path d="M0 0 C-4 -10 -16 -16 -16 -28 A16 16 0 1 1 16 -28 C16 -16 4 -10 0 0Z" style={{ fill: color }} />
        <text y={-23} textAnchor="middle">{mark}</text>
      </g>
    </g>
  );
}

type AnswerShape =
  | { kind: "point"; at: LonLat }
  | { kind: "zone"; polygons: LonLat[][] }
  | { kind: "line"; axis: "lat" | "lon"; value: number; onCountry: string };

function answerShape(m: Mission): AnswerShape {
  return m.target;
}

function nearestTarget(a: AnswerShape, p: LonLat): LonLat {
  if (a.kind === "point") return a.at;
  if (a.kind === "zone") return nearestOnPolygons(p, a.polygons);
  return a.axis === "lat" ? [p[0], a.value] : [a.value, p[1]];
}

function Answer({ answer, mission, toXY, sx, sy, geoTransform, w, h }: {
  answer: AnswerShape; mission: Mission; toXY(p: LonLat): [number, number]; sx: number; sy: number; geoTransform: string; w: number; h: number;
}) {
  const rings = mission.rings ?? DEFAULT_RINGS[mission.view];
  const tiers = ["gold", "silver", "bronze"] as const;
  if (answer.kind === "point") {
    const [x, y] = toXY(answer.at);
    const cos = Math.cos((answer.at[1] * Math.PI) / 180);
    return (
      <g className={styles.answer} aria-hidden="true">
        {[...rings].reverse().map((km, i) => (
          <ellipse key={km} cx={x} cy={y} rx={(km / (KM_PER_DEG_LAT * cos)) * sx} ry={(km / KM_PER_DEG_LAT) * sy} className={styles[`ring_${tiers[2 - i]}`]} />
        ))}
        <circle cx={x} cy={y} r={7} className={styles.target} />
      </g>
    );
  }
  if (answer.kind === "zone") {
    return (
      <g className={styles.answer} aria-hidden="true" transform={geoTransform}>
        {[...rings.slice(1)].reverse().map((km, i) => (
          <path key={km} d={answer.polygons.map(ringPath).join("")} className={styles[`zone_${i === 0 ? "bronze" : "silver"}`]} style={{ strokeWidth: (km / KM_PER_DEG_LAT) * 2 }} />
        ))}
        <path d={answer.polygons.map(ringPath).join("")} className={styles.zone_gold} vectorEffect="non-scaling-stroke" />
      </g>
    );
  }
  const band = (rings[0] / KM_PER_DEG_LAT) * sy;
  if (answer.axis === "lat") {
    const [, y] = toXY([0, answer.value]);
    return (
      <g className={styles.answer} aria-hidden="true">
        <rect x={0} y={y - band} width={w} height={band * 2} className={styles.lineBand} clipPath="url(#ce-line-land)" />
        <line x1={0} x2={w} y1={y} y2={y} className={styles.lineTarget} clipPath="url(#ce-line-land)" />
      </g>
    );
  }
  const [x] = toXY([answer.value, 0]);
  return (
    <g className={styles.answer} aria-hidden="true">
      <rect x={x - band} y={0} width={band * 2} height={h} className={styles.lineBand} clipPath="url(#ce-line-land)" />
      <line x1={x} x2={x} y1={0} y2={h} className={styles.lineTarget} clipPath="url(#ce-line-land)" />
    </g>
  );
}

const MEDAL = { gold: "🥇", silver: "🥈", bronze: "🥉", none: "✋" } as const;

function RevealedPin({ pin, i, answer, toXY, tag }: { pin: RevealPin; i: number; answer: AnswerShape; toXY(p: LonLat): [number, number]; tag: [number, number] }) {
  const [x, y] = toXY(pin.at);
  const [tx, ty] = toXY(nearestTarget(answer, pin.at));
  const len = Math.hypot(tx - x, ty - y);
  const delay = { animationDelay: `${i * 90}ms` };
  return (
    <g>
      {len > 6 && (
        <line x1={x} y1={y} x2={tx} y2={ty} className={styles.distance} style={{ stroke: pin.color, strokeDasharray: `6 5`, ...delay }} />
      )}
      <Pin at={[x, y]} color={pin.color} mark={pin.mark} className={styles.dropIn} />
      <g transform={`translate(${tag[0]} ${tag[1]})`}>
      <g className={styles.scoreTag} style={delay}>
        <rect x={-TAG_W / 2} y={-TAG_H / 2} width={TAG_W} height={TAG_H} rx={TAG_H / 2} style={{ stroke: pin.color }} />
        <text y={5} textAnchor="middle">
          {MEDAL[pin.score.medal]} +{pin.score.points + (pin.satellite && pin.score.medal === "gold" ? 30 : 0)}
          {pin.score.km > 0.5 ? ` · ${Math.round(pin.score.km)} กม.` : ""}
        </text>
      </g>
      </g>
    </g>
  );
}

/** Fit a named view to the box's aspect. */
export function viewFor(view: keyof typeof VIEWS, aspect: number): Bounds {
  return fitToAspect(VIEWS[view], aspect);
}
