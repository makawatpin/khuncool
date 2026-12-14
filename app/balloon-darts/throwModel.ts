/*
 * Turning a swipe into a dart throw. Kept out of the scene so the feel of
 * the flick (how hard is "hard enough", how far a slanted swipe drifts) can
 * be tuned and tested on its own.
 *
 * World units: the board stands at z = 0 and faces +z, y is up. The dart
 * waits on the counter near the camera and flies towards -z.
 *
 * Rather than solve for a launch angle and let the landing point fall where
 * it may, the swipe decides where the dart lands and the arc is built to
 * reach it under gravity. That keeps the rule a child can learn simple —
 * flick harder to hit higher, slant the flick to go sideways — while the
 * flight still looks like a real lob.
 */

export const GRAVITY = 9.8;
export const DART_START = { x: 0, y: 1.05, z: 6.6 };

/** Swipe velocity in canvas heights per second; up is positive y. */
export type Swipe = { vx: number; vy: number };

export type Launch = {
  start: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  /** Seconds to reach `planeZ`. */
  t: number;
  planeZ: number;
  land: { x: number; y: number };
};

/** Slower than this (or not upward enough) is a fumble, not a throw. */
export const MIN_UP_SPEED = 0.45;

/** Height on the board a swipe of this upward speed lands at. */
export function landingHeight(vy: number): number {
  return 0.35 + 1.3 * vy;
}

/** Sideways drift: the slant of the swipe (dx per dy) times a reach. */
export const SIDE_REACH = 5.2;

export function isThrow(s: Swipe): boolean {
  if (!(s.vy >= MIN_UP_SPEED)) return false;
  // Anything flatter than about 63° off vertical is a sideways wipe.
  return Math.abs(s.vx) <= s.vy * 2;
}

export function launchFor(s: Swipe, planeZ: number, start = DART_START): Launch {
  const land = {
    x: start.x + (s.vx / s.vy) * SIDE_REACH,
    y: landingHeight(s.vy),
  };
  return aimAt(land, planeZ, s.vy, start);
}

/**
 * The arc from `start` that crosses `planeZ` at `land`. A harder flick
 * flies faster (shorter flight time), so strong throws look strong.
 */
export function aimAt(
  land: { x: number; y: number },
  planeZ: number,
  power: number,
  start = DART_START,
): Launch {
  const speedZ = 9 + 2.4 * Math.min(Math.max(power, 0), 5);
  const t = (start.z - planeZ) / speedZ;
  const vel = {
    x: (land.x - start.x) / t,
    y: (land.y - start.y + 0.5 * GRAVITY * t * t) / t,
    z: -speedZ,
  };
  return { start: { ...start }, vel, t, planeZ, land: { ...land } };
}

export function positionAt(l: Launch, t: number) {
  return {
    x: l.start.x + l.vel.x * t,
    y: l.start.y + l.vel.y * t - 0.5 * GRAVITY * t * t,
    z: l.start.z + l.vel.z * t,
  };
}

export function velocityAt(l: Launch, t: number) {
  return { x: l.vel.x, y: l.vel.y - GRAVITY * t, z: l.vel.z };
}

/**
 * Easy mode's helping hand: if the dart would land within `reach` of a
 * balloon, bend the same throw onto the nearest one. The flight time stays
 * the same, so the throw still feels like the one the child made.
 */
export function assist(
  l: Launch,
  targets: { x: number; y: number }[],
  reach: number,
): { launch: Launch; target: number } {
  let best = -1;
  let bestD = reach;
  targets.forEach((p, i) => {
    const d = Math.hypot(p.x - l.land.x, p.y - l.land.y);
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  });
  if (best < 0) return { launch: l, target: -1 };
  const power = (-l.vel.z - 9) / 2.4;
  return { launch: aimAt(targets[best], l.planeZ, power, l.start), target: best };
}

/** Swipe velocity from the last pointer samples (canvas-height units, y up). */
export function swipeFromSamples(
  samples: { x: number; y: number; t: number }[],
  height: number,
  windowMs = 90,
): Swipe {
  if (samples.length < 2 || height <= 0) return { vx: 0, vy: 0 };
  const last = samples[samples.length - 1];
  let first = samples[samples.length - 2];
  for (let i = samples.length - 2; i >= 0; i--) {
    first = samples[i];
    if (last.t - samples[i].t >= windowMs) break;
  }
  const dt = Math.max(last.t - first.t, 8) / 1000;
  return {
    vx: (last.x - first.x) / height / dt,
    vy: -(last.y - first.y) / height / dt,
  };
}
