/*
 * Scenery for the mountain climb, in a flat "game background" style: layered
 * faceted mountains (each peak split into a lit and a shaded face), two-tone
 * clouds, and a slate cliff built from extruded slabs and ledges so it reads
 * as having depth rather than as a flat texture.
 *
 * Everything vertical is in units of the stage height (1 = one screen), with
 * y = 0 at the foot of the mountain and growing upward. The cliff tapers
 * toward the summit, so the climbers' lanes converge as they near the top and
 * the background shows on both sides.
 */

export const JAG_STEP = 0.08;

const SUMMIT_METERS = [300, 650, 1200, 2000, 3200];

type Peak = { x: number; w: number; h: number };

export type Scene = {
  mult: number;
  start: number;
  summit: number;
  meters: number;
  jagL: number[];
  jagR: number[];
  far: Peak[];
  mid: Peak[];
  near: Peak[];
  clouds: { x: number; y: number; s: number; v: number }[];
  streaks: { x: number; y: number; w: number }[];
  slabs: { u: number; y: number; pts: number[]; tone: number }[];
  ledges: { y: number; wave: number; bushes: { u: number; s: number }[] }[];
  holds: { u: number; y: number; r: number; c: number; n: number }[];
  crystals: { u: number; y: number; s: number; flip: boolean }[];
  cracks: { u: number; y: number; pts: number[] }[];
  groundBush: { x: number; s: number }[];
  groundCrystal: { x: number; s: number; flip: boolean }[];
};

const HOLD_COLORS = ["#F7A325", "#F4743B", "#FFC93C", "#F25C7A", "#7ED957"];

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function peaks(n: number, hMin: number, hMax: number): Peak[] {
  const out: Peak[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      x: (i + rnd(0.1, 0.9)) / n,
      w: rnd(0.12, 0.22),
      h: rnd(hMin, hMax),
    });
  }
  return out.sort((a, b) => a.h - b.h);
}

export function buildScene(height: number): Scene {
  const mult = 2.6 + (height - 1) * 0.9;
  const start = 0.2;
  const summit = mult - 0.24;
  const top = summit - 0.05;

  const jagN = Math.ceil((summit + 1) / JAG_STEP) + 2;
  const jagL: number[] = [];
  const jagR: number[] = [];
  for (let i = 0; i < jagN; i++) {
    jagL.push(rnd(0, 0.025));
    jagR.push(rnd(0, 0.025));
  }

  const slabs: Scene["slabs"] = [];
  for (let i = 0, n = Math.round(mult * 16); i < n; i++) {
    const k = 5 + Math.floor(Math.random() * 2);
    const r = rnd(0.05, 0.11);
    const pts: number[] = [];
    for (let j = 0; j < k; j++) {
      const a = (j / k) * Math.PI * 2 + rnd(-0.25, 0.25);
      const rr = r * rnd(0.7, 1.1);
      pts.push(Math.cos(a) * rr * 1.25, Math.sin(a) * rr * 0.75);
    }
    slabs.push({ u: rnd(-0.95, 0.95), y: rnd(0.15, top), pts, tone: Math.random() });
  }

  const ledges: Scene["ledges"] = [];
  for (let y = rnd(0.6, 0.75); y < summit - 0.45; y += rnd(0.55, 0.75)) {
    const bushes: { u: number; s: number }[] = [];
    for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++)
      bushes.push({ u: rnd(-0.95, 0.95), s: rnd(0.7, 1.2) });
    ledges.push({ y, wave: Math.random() * 6.28, bushes });
  }

  const holds: Scene["holds"] = [];
  for (let i = 0, n = Math.round(mult * 22); i < n; i++) {
    holds.push({
      u: rnd(-0.9, 0.9),
      y: rnd(0.25, top),
      r: rnd(0.009, 0.014),
      c: i % HOLD_COLORS.length,
      n: 1 + Math.floor(Math.random() * 3),
    });
  }

  const crystals: Scene["crystals"] = [];
  for (let i = 0, n = Math.round(mult * 3); i < n; i++) {
    crystals.push({
      u: Math.random() < 0.5 ? rnd(-0.98, -0.7) : rnd(0.7, 0.98),
      y: rnd(0.3, summit - 0.5),
      s: rnd(0.7, 1.3),
      flip: Math.random() < 0.5,
    });
  }

  const cracks: Scene["cracks"] = [];
  for (let i = 0, n = Math.round(mult * 6); i < n; i++) {
    const pts: number[] = [];
    let dx = 0;
    let dy = 0;
    for (let k = 0, segs = 3 + Math.floor(Math.random() * 3); k < segs; k++) {
      dx += rnd(-0.06, 0.06);
      dy += rnd(0.02, 0.05);
      pts.push(dx, dy);
    }
    cracks.push({ u: rnd(-0.85, 0.85), y: rnd(0.2, summit - 0.6), pts });
  }

  const clouds: Scene["clouds"] = [];
  for (let i = 0; i < 6; i++)
    clouds.push({ x: Math.random(), y: i / 6 + rnd(0, 0.12), s: rnd(0.7, 1.3), v: rnd(0.004, 0.009) });
  const streaks: Scene["streaks"] = [];
  for (let i = 0; i < 9; i++) streaks.push({ x: Math.random(), y: Math.random(), w: rnd(0.12, 0.3) });

  const groundBush: Scene["groundBush"] = [];
  for (let x = rnd(0, 0.05); x < 1; x += rnd(0.06, 0.13)) groundBush.push({ x, s: rnd(0.8, 1.3) });
  const groundCrystal: Scene["groundCrystal"] = [];
  for (let x = rnd(0, 0.06); x < 1; x += rnd(0.1, 0.18))
    groundCrystal.push({ x, s: rnd(0.8, 1.4), flip: Math.random() < 0.5 });

  return {
    mult,
    start,
    summit,
    meters: SUMMIT_METERS[height - 1],
    jagL,
    jagR,
    far: peaks(7, 0.22, 0.38),
    mid: peaks(6, 0.2, 0.32),
    near: peaks(5, 0.14, 0.24),
    clouds,
    streaks,
    slabs,
    ledges,
    holds,
    crystals,
    cracks,
    groundBush,
    groundCrystal,
  };
}

/** Half the cliff's width at height wy, in px. */
export function wallHalf(sc: Scene, wy: number, W: number) {
  const t = Math.max(0, Math.min(1, wy / sc.summit));
  return W * (0.47 - 0.17 * t);
}

/** Screen x of a lane (0..1) at height wy. */
export function laneX(sc: Scene, lane: number, wy: number, W: number) {
  return W / 2 + (lane - 0.5) * 2 * (wallHalf(sc, wy, W) - W * 0.07);
}

/** Screen x of a point given as -1..1 across the cliff at height wy. */
function wallX(sc: Scene, u: number, wy: number, W: number) {
  return W / 2 + u * (wallHalf(sc, wy, W) - W * 0.02);
}

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round((((pa >> s) & 255) * (1 - t)) + (((pb >> s) & 255) * t));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function jagAt(arr: number[], wy: number) {
  const i = Math.max(0, Math.min(arr.length - 2, Math.floor(wy / JAG_STEP)));
  const f = Math.max(0, Math.min(1, wy / JAG_STEP - i));
  return arr[i] + (arr[i + 1] - arr[i]) * f;
}

// ---------------------------------------------------------------- backdrop

function drawCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const blobs: [number, number, number][] = [
    [-1.55, 0.05, 0.8],
    [-0.6, -0.45, 1.1],
    [0.55, -0.6, 1.25],
    [1.6, -0.05, 0.85],
  ];
  const body = () => {
    ctx.beginPath();
    for (const [dx, dy, rr] of blobs) {
      ctx.moveTo(cx + dx * r + rr * r, cy + dy * r);
      ctx.arc(cx + dx * r, cy + dy * r, rr * r, 0, Math.PI * 2);
    }
    ctx.rect(cx - 2.35 * r, cy, 4.7 * r, 0.55 * r);
  };
  // shaded underside
  ctx.save();
  body();
  ctx.clip();
  ctx.fillStyle = "#BDE3F8";
  ctx.fillRect(cx - 3 * r, cy - 2.2 * r, 6 * r, 3 * r);
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  for (const [dx, dy, rr] of blobs) {
    ctx.moveTo(cx + dx * r + rr * r * 0.92, cy + dy * r - 0.22 * r);
    ctx.arc(cx + dx * r - 0.05 * r, cy + dy * r - 0.22 * r, rr * r * 0.92, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function drawRange(
  ctx: CanvasRenderingContext2D,
  list: Peak[],
  baseY: number,
  W: number,
  H: number,
  lit: string,
  dark: string,
) {
  ctx.fillStyle = dark;
  ctx.fillRect(0, baseY, W, H - baseY + 2);
  for (const p of list) {
    const ax = p.x * W;
    const ay = baseY - p.h * H;
    const half = p.w * W;
    const foot = ax + half * 0.18;
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.moveTo(ax - half, baseY + 1);
    ctx.lineTo(ax, ay);
    ctx.lineTo(foot, baseY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + half, baseY + 1);
    ctx.lineTo(foot, baseY + 1);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  sc: Scene,
  W: number,
  H: number,
  cam: number,
  now: number,
) {
  const alt = cam / Math.max(0.01, sc.mult - 1);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mix("#2470B8", "#163F7C", alt));
  sky.addColorStop(0.65, mix("#3FA4E0", "#2C7CC4", alt));
  sky.addColorStop(1, mix("#7ED6F4", "#5BB6E8", alt));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // thin wind streaks
  ctx.fillStyle = "rgba(255,255,255,.12)";
  for (const st of sc.streaks) {
    const y = ((st.y * 1.3 + cam * 0.04) % 1.3) * H - H * 0.15;
    const x = (((st.x + now / 90000) % 1.3) - 0.15) * W;
    ctx.beginPath();
    ctx.roundRect(x, y, st.w * W, H * 0.011, H * 0.006);
    ctx.fill();
  }

  // clouds, behind the ranges
  for (const cl of sc.clouds) {
    const cx = (((cl.x + (now / 1000) * cl.v) % 1.3) - 0.15) * W;
    const cy = ((cl.y + cam * 0.3) % 1.2) * H - H * 0.12;
    drawCloud(ctx, cx, cy, H * 0.045 * cl.s);
  }

  drawRange(ctx, sc.far, H * 0.6 + cam * H * 0.05, W, H, "#9ADDF3", "#7CC9EC");
  drawRange(ctx, sc.mid, H * 0.74 + cam * H * 0.13, W, H, "#55B3E2", "#3D95CF");
  drawRange(ctx, sc.near, H * 0.9 + cam * H * 0.24, W, H, "#3384BE", "#256AA3");
}

// ---------------------------------------------------------------- cliff

function drawCrystal(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, flip: boolean) {
  const d = flip ? -1 : 1;
  const shard = (ox: number, h: number, w: number, lean: number) => {
    const bx = x + ox * d;
    const tipX = bx + lean * d;
    ctx.fillStyle = "#8FE0F8";
    ctx.beginPath();
    ctx.moveTo(bx - w, y);
    ctx.lineTo(bx - w + lean * d * 0.6, y - h * 0.7);
    ctx.lineTo(tipX, y - h);
    ctx.lineTo(bx, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3BA6DD";
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.lineTo(tipX, y - h);
    ctx.lineTo(bx + w + lean * d * 0.6, y - h * 0.7);
    ctx.lineTo(bx + w, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1E4F78";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx - w, y);
    ctx.lineTo(bx - w + lean * d * 0.6, y - h * 0.7);
    ctx.lineTo(tipX, y - h);
    ctx.lineTo(bx + w + lean * d * 0.6, y - h * 0.7);
    ctx.lineTo(bx + w, y);
    ctx.stroke();
  };
  shard(-s * 0.45, s * 0.7, s * 0.16, -s * 0.12);
  shard(s * 0.35, s * 0.55, s * 0.14, s * 0.14);
  shard(0, s, s * 0.2, s * 0.05);
}

function drawBush(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const blade = (color: string, scale: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - s * 1.1 * scale, y);
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const bx = x - s * 1.1 * scale + (i / n) * s * 2.2 * scale;
      const h = (0.55 + 0.45 * Math.sin((i / n) * Math.PI)) * s * scale;
      ctx.lineTo(bx - s * 0.06, y - h * (i % 2 ? 0.75 : 1));
      ctx.lineTo(bx + s * 0.06, y - h * 0.55);
    }
    ctx.lineTo(x + s * 1.1 * scale, y);
    ctx.closePath();
    ctx.fill();
  };
  blade("#2F8F2E", 1);
  blade("#5BBF3A", 0.82);
  blade("#8EDB57", 0.45);
}

function drawHold(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: number, n: number) {
  const base = HOLD_COLORS[c];
  const offs: [number, number][] = [
    [0, 0],
    [r * 1.3, r * 0.35],
    [-r * 1.1, r * 0.45],
  ];
  for (let i = 0; i < n; i++) {
    const [dx, dy] = offs[i];
    ctx.fillStyle = "rgba(20,30,40,.35)";
    ctx.beginPath();
    ctx.arc(x + dx + r * 0.25, y + dy + r * 0.3, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.18)";
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.beginPath();
    ctx.arc(x + dx - r * 0.35, y + dy - r * 0.35, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draws the cliff and returns its outline, for anything that must clip to it. */
export function drawCliff(
  ctx: CanvasRenderingContext2D,
  sc: Scene,
  W: number,
  H: number,
  cam: number,
) {
  const sy = (wy: number) => H - (wy - cam) * H;
  const lo = Math.max(0, cam - 0.15);
  const apex = sc.summit + 0.32;
  const hi = Math.min(sc.summit, cam + 1.15);
  const leftX = (wy: number) => W / 2 - wallHalf(sc, wy, W) - jagAt(sc.jagL, wy) * W;
  const rightX = (wy: number) => W / 2 + wallHalf(sc, wy, W) + jagAt(sc.jagR, wy) * W;

  const wall = new Path2D();
  const stepY = JAG_STEP / 2;
  wall.moveTo(leftX(lo), sy(lo) + 4);
  for (let wy = lo; wy < hi; wy += stepY) wall.lineTo(leftX(wy), sy(wy));
  wall.lineTo(leftX(hi), sy(hi));
  const showPeak = cam + 1.15 > sc.summit;
  if (showPeak) {
    const lx = leftX(sc.summit);
    const rx = rightX(sc.summit);
    wall.lineTo(lerpN(lx, W / 2, 0.35), sy(sc.summit + 0.14));
    wall.lineTo(lerpN(lx, W / 2, 0.55), sy(sc.summit + 0.11));
    wall.lineTo(W / 2, sy(apex));
    wall.lineTo(lerpN(rx, W / 2, 0.5), sy(sc.summit + 0.15));
    wall.lineTo(lerpN(rx, W / 2, 0.3), sy(sc.summit + 0.09));
  }
  wall.lineTo(rightX(hi), sy(hi));
  for (let wy = hi; wy > lo; wy -= stepY) wall.lineTo(rightX(wy), sy(wy));
  wall.lineTo(rightX(lo), sy(lo) + 4);
  wall.closePath();

  // side thickness, so the cliff stands off the sky
  ctx.save();
  ctx.translate(W * 0.016, H * 0.01);
  ctx.fillStyle = "#2B3A48";
  ctx.fill(wall);
  ctx.restore();

  const face = ctx.createLinearGradient(W * 0.1, 0, W * 0.9, 0);
  face.addColorStop(0, "#7A8C9B");
  face.addColorStop(0.45, "#66788A");
  face.addColorStop(1, "#526376");
  ctx.fillStyle = face;
  ctx.fill(wall);

  ctx.save();
  ctx.clip(wall);

  // extruded slabs
  const d = H * 0.012;
  for (const sl of sc.slabs) {
    if (sl.y > cam + 1.3 || sl.y < cam - 0.25) continue;
    const cx = wallX(sc, sl.u, sl.y, W);
    const cy = sy(sl.y);
    const path = new Path2D();
    for (let i = 0; i < sl.pts.length; i += 2) {
      const px = cx + sl.pts[i] * H;
      const py = cy + sl.pts[i + 1] * H;
      if (i === 0) path.moveTo(px, py);
      else path.lineTo(px, py);
    }
    path.closePath();
    ctx.save();
    ctx.translate(d * 0.7, d);
    ctx.fillStyle = "#3D4C5B";
    ctx.fill(path);
    ctx.restore();
    ctx.fillStyle = sl.tone < 0.5 ? "#7F91A0" : "#728596";
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = "rgba(255,255,255,.16)";
    ctx.translate(-d * 0.6, -d * 0.8);
    ctx.fill(path);
    ctx.restore();
  }

  // cracks
  ctx.strokeStyle = "rgba(30,42,54,.45)";
  ctx.lineWidth = Math.max(1.5, H * 0.004);
  ctx.lineCap = "round";
  for (const cr of sc.cracks) {
    if (cr.y > cam + 1.4 || cr.y < cam - 0.4) continue;
    ctx.beginPath();
    ctx.moveTo(wallX(sc, cr.u, cr.y, W), sy(cr.y));
    for (let i = 0; i < cr.pts.length; i += 2)
      ctx.lineTo(wallX(sc, cr.u + cr.pts[i], cr.y + cr.pts[i + 1], W), sy(cr.y + cr.pts[i + 1]));
    ctx.stroke();
  }

  // ledges: lit lip, front face, shadow underneath, bushes on top
  for (const lg of sc.ledges) {
    if (lg.y > cam + 1.2 || lg.y < cam - 0.2) continue;
    const y = sy(lg.y);
    const x0 = leftX(lg.y) - 10;
    const x1 = rightX(lg.y) + 10;
    const wave = (x: number) => Math.sin(x / (W * 0.07) + lg.wave) * H * 0.006;
    const shadow = ctx.createLinearGradient(0, y + H * 0.03, 0, y + H * 0.1);
    shadow.addColorStop(0, "rgba(15,25,35,.38)");
    shadow.addColorStop(1, "rgba(15,25,35,0)");
    ctx.fillStyle = shadow;
    ctx.fillRect(x0, y + H * 0.03, x1 - x0, H * 0.07);
    ctx.beginPath();
    ctx.moveTo(x0, y + wave(x0));
    for (let x = x0; x <= x1; x += W * 0.02) ctx.lineTo(x, y + wave(x));
    ctx.lineTo(x1, y + H * 0.034);
    ctx.lineTo(x0, y + H * 0.034);
    ctx.closePath();
    ctx.fillStyle = "#55677A";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x0, y + wave(x0));
    for (let x = x0; x <= x1; x += W * 0.02) ctx.lineTo(x, y + wave(x));
    for (let x = x1; x >= x0; x -= W * 0.02) ctx.lineTo(x, y + wave(x) + H * 0.013);
    ctx.closePath();
    ctx.fillStyle = "#A3B3C0";
    ctx.fill();
    for (const b of lg.bushes) {
      const bx = wallX(sc, b.u, lg.y, W);
      drawBush(ctx, bx, y + wave(bx) + H * 0.004, H * 0.035 * b.s);
    }
  }

  // crystals near the edges
  for (const cr of sc.crystals) {
    if (cr.y > cam + 1.2 || cr.y < cam - 0.2) continue;
    drawCrystal(ctx, wallX(sc, cr.u, cr.y, W), sy(cr.y), H * 0.07 * cr.s, cr.flip);
  }

  // climbing holds
  for (const h of sc.holds) {
    if (h.y > cam + 1.1 || h.y < cam - 0.1) continue;
    drawHold(ctx, wallX(sc, h.u, h.y, W), sy(h.y), h.r * H, h.c, h.n);
  }

  // snow cap: zigzag edge, faceted like the peaks behind (lit left, shaded right)
  const capY = sc.summit - 0.32;
  if (cam + 1.2 > capY) {
    const snow = new Path2D();
    const steps = 22;
    snow.moveTo(0, sy(apex + 0.1));
    snow.lineTo(0, sy(capY));
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * W;
      snow.lineTo(x, sy(capY + (i % 2 ? 0.06 : -0.02) + Math.sin(i * 1.7) * 0.02));
    }
    snow.lineTo(W, sy(apex + 0.1));
    snow.closePath();
    ctx.fillStyle = "rgba(15,25,35,.25)";
    ctx.save();
    ctx.translate(0, H * 0.012);
    ctx.fill(snow);
    ctx.restore();
    ctx.fillStyle = "#F4FBFF";
    ctx.fill(snow);
    ctx.save();
    ctx.clip(snow);
    ctx.fillStyle = "#D2E9F7";
    ctx.beginPath();
    ctx.moveTo(W / 2, sy(apex));
    ctx.lineTo(W * 0.62, sy(capY - 0.2));
    ctx.lineTo(W, sy(capY - 0.2));
    ctx.lineTo(W, sy(apex));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#E4F3FC";
    ctx.beginPath();
    ctx.moveTo(W * 0.3, sy(sc.summit + 0.05));
    ctx.lineTo(W * 0.42, sy(capY - 0.1));
    ctx.lineTo(W * 0.2, sy(capY - 0.1));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  ctx.strokeStyle = "#22303C";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.stroke(wall);
}

function lerpN(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

// ---------------------------------------------------------------- ground

function drawPine(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
  ctx.fillStyle = "#24445E";
  for (let i = 0; i < 3; i++) {
    const ty = y - h * (0.35 + i * 0.25);
    const w = h * (0.32 - i * 0.07);
    ctx.beginPath();
    ctx.moveTo(x, ty - h * 0.3);
    ctx.lineTo(x - w, ty + h * 0.12);
    ctx.lineTo(x + w, ty + h * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(x - h * 0.03, y - h * 0.2, h * 0.06, h * 0.2);
}

function drawPalm(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, flip: boolean) {
  const d = flip ? -1 : 1;
  const topX = x + h * 0.18 * d;
  const topY = y - h;
  ctx.strokeStyle = "#6B4A35";
  ctx.lineWidth = h * 0.07;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - h * 0.05 * d, y - h * 0.6, topX, topY);
  ctx.stroke();
  const leaves = [-2.6, -2.0, -1.2, -0.5, 0.2];
  for (const a0 of leaves) {
    const a = flip ? Math.PI - a0 : a0;
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(a);
    ctx.fillStyle = "#2E8B3A";
    ctx.beginPath();
    ctx.ellipse(h * 0.25, 0, h * 0.27, h * 0.075, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4CB648";
    ctx.beginPath();
    ctx.ellipse(h * 0.24, -h * 0.015, h * 0.24, h * 0.04, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawGround(
  ctx: CanvasRenderingContext2D,
  sc: Scene,
  W: number,
  H: number,
  cam: number,
) {
  const sy = (wy: number) => H - (wy - cam) * H;
  const top = sy(0.13);
  if (top > H + 20) return;
  drawPine(ctx, W * 0.03, top, H * 0.2);
  drawPine(ctx, W * 0.965, top, H * 0.23);
  drawPalm(ctx, W * 0.075, top, H * 0.24, false);
  drawPalm(ctx, W * 0.925, top, H * 0.21, true);

  ctx.fillStyle = "#1F2C38";
  ctx.fillRect(0, top, W, H - top + 4);
  ctx.fillStyle = "#606E79";
  ctx.fillRect(0, top, W, H * 0.07);
  ctx.fillStyle = "#97A4AE";
  ctx.fillRect(0, top, W, H * 0.016);
  ctx.fillStyle = "#4C5964";
  ctx.beginPath();
  ctx.ellipse(W * 0.34, top + H * 0.045, W * 0.05, H * 0.012, 0, 0, Math.PI * 2);
  ctx.ellipse(W * 0.71, top + H * 0.05, W * 0.035, H * 0.01, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.fillRect(0, top + H * 0.07, W, H * 0.02);

  for (const b of sc.groundBush) {
    if (b.x > 0.14 && b.x < 0.86 && b.s < 1) continue;
    drawBush(ctx, b.x * W, top + 2, H * 0.04 * b.s);
  }
  for (const c of sc.groundCrystal) drawCrystal(ctx, c.x * W, top + H * 0.2, H * 0.11 * c.s, c.flip);
}
