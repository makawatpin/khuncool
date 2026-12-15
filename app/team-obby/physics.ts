/*
 * The runner's movement: pure, fixed-step, no three.js. Side-on platformer
 * rules tuned for children on a tablet: a forgiving jump (coyote time and a
 * jump buffer, so a tap a moment too early or late still counts), a short
 * hop when the button is let go early, and moving platforms that carry you.
 */
import { platAt, type Course } from "./course";

export const SPEED = 6.4;
export const GRAVITY = 32;
export const JUMP_V = 12;
export const BOUNCE_V = 18;
export const HALF_W = 0.34;
export const HEIGHT = 1.7;
export const FALL_Y = -6;
const COYOTE = 0.11;
const BUFFER = 0.14;

export type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  groundId: number;
  coyote: number;
  buffer: number;
  facing: 1 | -1;
  /** Jump presses already consumed, compared with Input.presses. */
  seen: number;
  /** Rising off a bounce pad: full height whether or not jump is held. */
  boosted: boolean;
};

export type Input = { left: boolean; right: boolean; jumpHeld: boolean; presses: number };

export type StepEvents = { jumped: boolean; landed: boolean; bounced: boolean; fell: boolean };

export function newBody(x: number, y: number, presses = 0): Body {
  return { x, y, vx: 0, vy: 0, grounded: true, groundId: -1, coyote: COYOTE, buffer: 0, facing: 1, seen: presses, boosted: false };
}

export function emptyInput(): Input {
  return { left: false, right: false, jumpHeld: false, presses: 0 };
}

/** Max height a normal jump reaches, for course checks. */
export const JUMP_HEIGHT = (JUMP_V * JUMP_V) / (2 * GRAVITY);

/** Advance `b` by `dt` seconds, ending at course time `t`. Mutates `b`. */
export function step(b: Body, input: Input, course: Course, t: number, dt: number): StepEvents {
  const ev: StepEvents = { jumped: false, landed: false, bounced: false, fell: false };
  const plats = course.plats;
  const wasGrounded = b.grounded;

  // Ride whatever we stand on.
  if (b.grounded && b.groundId >= 0) {
    const p = plats[b.groundId];
    if (p.move) {
      const before = platAt(p, t - dt);
      const now = platAt(p, t);
      b.x += now.x0 - before.x0;
      b.y = now.top;
    }
  }

  // Run.
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) b.facing = dir > 0 ? 1 : -1;
  const target = dir * SPEED;
  const accel = (b.grounded ? 70 : 42) * dt;
  b.vx += Math.max(-accel, Math.min(accel, target - b.vx));

  // Jump, with a little forgiveness either side of the ledge.
  if (input.presses !== b.seen) {
    b.seen = input.presses;
    b.buffer = BUFFER;
  } else {
    b.buffer = Math.max(0, b.buffer - dt);
  }
  b.coyote = b.grounded ? COYOTE : Math.max(0, b.coyote - dt);
  if (b.buffer > 0 && b.coyote > 0) {
    b.vy = JUMP_V;
    b.grounded = false;
    b.groundId = -1;
    b.coyote = 0;
    b.buffer = 0;
    ev.jumped = true;
  }

  // Fall; let go of jump early for a shorter hop.
  if (b.vy <= 0) b.boosted = false;
  const g = b.vy > 0 && !input.jumpHeld && !b.boosted ? GRAVITY * 2.3 : GRAVITY;
  b.vy = Math.max(-28, b.vy - g * dt);

  // Horizontal move, stopped by block sides.
  let nx = b.x + b.vx * dt;
  for (const p of plats) {
    const box = platAt(p, t);
    if (b.y >= box.top - 0.06 || b.y + HEIGHT <= box.bottom + 0.02) continue;
    if (nx + HALF_W <= box.x0 || nx - HALF_W >= box.x1) continue;
    if (b.x <= (box.x0 + box.x1) / 2) {
      nx = Math.min(nx, box.x0 - HALF_W);
    } else {
      nx = Math.max(nx, box.x1 + HALF_W);
    }
    b.vx = 0;
  }
  b.x = nx;

  // Vertical move: land on tops, bump heads on slab bottoms.
  let ny = b.y + b.vy * dt;
  b.grounded = false;
  let landId = -1;
  let landTop = -Infinity;
  for (const p of plats) {
    const box = platAt(p, t);
    if (b.x + HALF_W <= box.x0 + 0.02 || b.x - HALF_W >= box.x1 - 0.02) continue;
    if (b.vy <= 0) {
      // A rising lift can pass a few cm above our feet within one step.
      if (b.y >= box.top - 0.3 && ny <= box.top && box.top > landTop) {
        landTop = box.top;
        landId = p.id;
      }
    } else if (b.y + HEIGHT <= box.bottom + 0.05 && ny + HEIGHT > box.bottom) {
      ny = box.bottom - HEIGHT;
      b.vy = 0;
    }
  }
  if (landId >= 0) {
    ny = landTop;
    const p = plats[landId];
    if (p.kind === "bounce") {
      b.vy = BOUNCE_V;
      b.boosted = true;
      ev.bounced = true;
    } else {
      b.vy = 0;
      b.grounded = true;
      b.groundId = landId;
      if (!wasGrounded) ev.landed = true;
    }
  } else {
    b.groundId = -1;
  }
  b.y = ny;

  if (b.y < FALL_Y) ev.fell = true;
  return ev;
}

/** True once the runner stands on checkpoint pad `seg` (or beyond its start). */
export function reachedPad(b: Body, course: Course, seg: number): boolean {
  const pad = course.pads[seg];
  if (!pad) return false;
  return b.grounded && b.groundId === pad.id && b.x >= pad.x0 + 0.25;
}
