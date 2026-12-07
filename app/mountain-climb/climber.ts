/*
 * Chibi climber: big head, short limbs, thick dark outline, and a face that
 * shows what is happening to them — focused while climbing, a sly grin while
 * pulling someone, wide-eyed shock while being pulled, dizzy afterwards, and
 * a big smile at the summit.
 *
 * Coordinates: (x, fy) is the point between the feet; s is the climber's
 * height in px.
 */

export const OUTLINE = "#22303C";
export const SKIN = "#FFD9B8";

export type Mood = "focus" | "sly" | "shock" | "dizzy" | "happy";

export type ChibiOpts = {
  x: number;
  fy: number;
  s: number;
  color: string;
  anim: number;
  now: number;
  seed: number;
  mood: Mood;
  /** Being yanked: dangling and stretched. */
  held: boolean;
  cheering: boolean;
  /** Arm drawn separately as the stretchy grabbing arm. */
  hideArm: "L" | "R" | null;
};

type Pt = { x: number; y: number };

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) =>
    Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** A limb as an outlined round-capped stroke. */
export function limb(
  ctx: CanvasRenderingContext2D,
  pts: Pt[],
  width: number,
  color: string,
  outline: number,
) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, c] of [
    [width + outline * 2, OUTLINE],
    [width, color],
  ] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 3) ctx.quadraticCurveTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y);
    else for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
}

export function mitten(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, outline: number) {
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = outline;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function face(ctx: CanvasRenderingContext2D, hy: number, s: number, mood: Mood, now: number, seed: number) {
  const ex = s * 0.078;
  const ey = hy + s * 0.045;
  const lw = Math.max(1.4, s * 0.022);
  ctx.lineCap = "round";
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = OUTLINE;
  ctx.lineWidth = lw;

  // blush
  ctx.fillStyle = "rgba(255,110,140,.45)";
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(d * s * 0.125, hy + s * 0.1, s * 0.038, s * 0.022, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = OUTLINE;

  const blink = (now / 100 + seed * 7) % 38 < 1.2;
  const dotEyes = (ry: number) => {
    for (const d of [-1, 1]) {
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.ellipse(d * ex, ey, s * 0.03, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(d * ex - s * 0.01, ey - ry * 0.4, s * 0.011, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  if (mood === "happy") {
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(d * ex, ey + s * 0.012, s * 0.03, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.fillStyle = "#B8324F";
    ctx.beginPath();
    ctx.arc(0, hy + s * 0.095, s * 0.05, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }
  if (mood === "shock") {
    for (const d of [-1, 1]) {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(d * ex, ey, s * 0.042, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(d * ex, ey, s * 0.013, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#B8324F";
    ctx.beginPath();
    ctx.ellipse(0, hy + s * 0.115, s * 0.028, s * 0.038, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }
  if (mood === "dizzy") {
    const r = s * 0.026;
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(d * ex - r, ey - r);
      ctx.lineTo(d * ex + r, ey + r);
      ctx.moveTo(d * ex + r, ey - r);
      ctx.lineTo(d * ex - r, ey + r);
      ctx.stroke();
    }
    ctx.beginPath();
    const mY = hy + s * 0.11;
    ctx.moveTo(-s * 0.04, mY);
    for (let i = 1; i <= 4; i++) ctx.lineTo(-s * 0.04 + i * s * 0.02, mY + (i % 2 ? -1 : 1) * s * 0.01);
    ctx.stroke();
    return;
  }
  if (mood === "sly") {
    for (const d of [-1, 1]) {
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.ellipse(d * ex, ey + s * 0.008, s * 0.03, s * 0.018, 0, 0, Math.PI * 2);
      ctx.fill();
      // slanted brows
      ctx.beginPath();
      ctx.moveTo(d * ex - d * s * 0.04, ey - s * 0.05);
      ctx.lineTo(d * ex + d * s * 0.03, ey - s * 0.03);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-s * 0.04, hy + s * 0.1);
    ctx.quadraticCurveTo(s * 0.0, hy + s * 0.13, s * 0.05, hy + s * 0.085);
    ctx.stroke();
    return;
  }
  // focus
  if (blink) {
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(d * ex - s * 0.028, ey);
      ctx.lineTo(d * ex + s * 0.028, ey);
      ctx.stroke();
    }
  } else dotEyes(s * 0.04);
  ctx.beginPath();
  ctx.arc(0, hy + s * 0.09, s * 0.03, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
}

/** Returns the shoulders in screen px, where a grabbing arm starts. */
export function drawChibi(ctx: CanvasRenderingContext2D, o: ChibiOpts) {
  const { s, color, now, mood, held, cheering } = o;
  const k = Math.sin(o.anim);
  const ol = Math.max(1.5, s * 0.03);
  let fy = o.fy;
  if (cheering) fy -= Math.abs(Math.sin(now / 160 + o.seed * 6)) * s * 0.12;

  // squash and stretch: a little bounce per reach, a long stretch when yanked
  const sqY = held ? 1.14 : 1 + 0.045 * Math.sin(o.anim * 2);
  const sqX = 1 / sqY;
  const wob =
    held || mood === "dizzy"
      ? Math.sin(now / 45 + o.seed * 10) * (held ? 0.2 : 0.08)
      : 0;

  ctx.save();
  ctx.translate(o.x, fy);
  ctx.scale(sqX, sqY);
  ctx.translate(0, -s * 0.4);
  ctx.rotate(wob);
  ctx.translate(0, s * 0.4);

  // contact shadow on the rock
  ctx.fillStyle = "rgba(15,25,35,.22)";
  ctx.beginPath();
  ctx.ellipse(s * 0.07, -s * 0.36, s * 0.24, s * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs
  const pants = shade(color, -0.5);
  const lift = cheering || held ? 0 : 1;
  const feet: Pt[] = held
    ? [
        { x: -s * 0.08, y: s * 0.04 + Math.sin(now / 60) * s * 0.03 },
        { x: s * 0.08, y: s * 0.04 - Math.sin(now / 60) * s * 0.03 },
      ]
    : [
        { x: -s * 0.12, y: -Math.max(0, k) * s * 0.08 * lift },
        { x: s * 0.12, y: -Math.max(0, -k) * s * 0.08 * lift },
      ];
  feet.forEach((f, i) => {
    const d = i ? 1 : -1;
    limb(ctx, [{ x: d * s * 0.07, y: -s * 0.2 }, { x: d * s * 0.12, y: (f.y - s * 0.2) / 2 }, f], s * 0.09, pants, ol);
    ctx.fillStyle = "#6B4A35";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = ol;
    ctx.beginPath();
    ctx.ellipse(f.x + d * s * 0.015, f.y + s * 0.01, s * 0.06, s * 0.042, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // backpack peeking out on both sides
  ctx.fillStyle = shade(color, -0.32);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = ol;
  ctx.beginPath();
  ctx.roundRect(-s * 0.2, -s * 0.47, s * 0.4, s * 0.25, s * 0.07);
  ctx.fill();
  ctx.stroke();

  // arms
  const shL: Pt = { x: -s * 0.13, y: -s * 0.4 };
  const shR: Pt = { x: s * 0.13, y: -s * 0.4 };
  let hL: Pt;
  let hR: Pt;
  if (cheering) {
    const w = Math.sin(now / 110 + o.seed * 5) * s * 0.05;
    hL = { x: -s * 0.3 + w, y: -s * 0.92 };
    hR = { x: s * 0.3 - w, y: -s * 0.92 };
  } else if (held) {
    hL = { x: -s * 0.34, y: -s * 0.72 + Math.sin(now / 50) * s * 0.1 };
    hR = { x: s * 0.34, y: -s * 0.72 - Math.sin(now / 50) * s * 0.1 };
  } else {
    hL = { x: -s * 0.3, y: -s * 0.7 - Math.max(0, -k) * s * 0.1 };
    hR = { x: s * 0.3, y: -s * 0.7 - Math.max(0, k) * s * 0.1 };
  }
  const sleeve = shade(color, -0.06);
  for (const [side, sh, h] of [
    ["L", shL, hL],
    ["R", shR, hR],
  ] as const) {
    if (o.hideArm === side) continue;
    const d = side === "L" ? -1 : 1;
    limb(ctx, [sh, { x: (sh.x + h.x) / 2 + d * s * 0.06, y: (sh.y + h.y) / 2 + s * 0.02 }, h], s * 0.085, sleeve, ol);
    mitten(ctx, h.x, h.y, s * 0.055, ol);
  }

  // body
  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = ol;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.32, s * 0.165, s * 0.155, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.28)";
  ctx.beginPath();
  ctx.ellipse(-s * 0.05, -s * 0.37, s * 0.06, s * 0.04, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = shade(color, -0.35);
  ctx.lineWidth = s * 0.028;
  ctx.beginPath();
  ctx.moveTo(-s * 0.09, -s * 0.44);
  ctx.lineTo(-s * 0.07, -s * 0.2);
  ctx.moveTo(s * 0.09, -s * 0.44);
  ctx.lineTo(s * 0.07, -s * 0.2);
  ctx.stroke();

  // head
  const hy = -s * 0.64;
  const r = s * 0.2;
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = ol;
  ctx.beginPath();
  ctx.arc(0, hy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // helmet with a lamp
  ctx.fillStyle = shade(color, 0.12);
  ctx.beginPath();
  ctx.arc(0, hy - s * 0.005, r * 1.08, Math.PI * 1.04, Math.PI * 1.96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.45, hy - r * 0.62, r * 0.22, r * 0.1, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFE36B";
  ctx.beginPath();
  ctx.arc(0, hy - r * 0.72, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  face(ctx, hy, s, mood, now, o.seed);

  if (mood === "shock") {
    ctx.fillStyle = "#7FD3FF";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = ol * 0.7;
    ctx.beginPath();
    ctx.moveTo(r * 1.15, hy - r * 0.55);
    ctx.quadraticCurveTo(r * 1.4, hy - r * 0.1, r * 1.15, hy - r * 0.02);
    ctx.quadraticCurveTo(r * 0.9, hy - r * 0.1, r * 1.15, hy - r * 0.55);
    ctx.fill();
    ctx.stroke();
  }
  if (mood === "dizzy") {
    ctx.fillStyle = "#FFD43B";
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = ol * 0.6;
    for (let i = 0; i < 3; i++) {
      const a = now / 220 + (i * Math.PI * 2) / 3;
      star(ctx, Math.cos(a) * r * 1.1, hy - r * 1.15 + Math.sin(a) * r * 0.3, s * 0.045);
    }
  }
  ctx.restore();

  const toScreen = (p: Pt) => ({ x: o.x + p.x * sqX, y: fy + p.y * sqY });
  return { shL: toScreen(shL), shR: toScreen(shR) };
}
