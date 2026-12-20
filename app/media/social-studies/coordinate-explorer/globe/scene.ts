/*
 * The round intro: a globe spins to ASEAN, then its skin unrolls into the
 * flat map, ending framed exactly on the round's view so the SVG map that
 * fades in underneath lines up with it.
 *
 * One mesh holds two shapes per vertex, a sphere and an equirectangular
 * sheet (both centred on the view's longitude), and the morph is a lerp
 * between them. An orthographic camera tweens from framing the globe to
 * framing the view's bounds on the sheet. Scale: 1 unit = 1 radian, so the
 * sheet and the globe agree at the centre.
 */

import * as THREE from "three";
import type { Bounds, LonLat } from "../geo";

const RAD = Math.PI / 180;
const SPIN = 1.1, HOLD = 0.15, MORPH = 0.95;
export const INTRO_SECONDS = SPIN + HOLD + MORPH;

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

function texture(land: LonLat[][]): THREE.CanvasTexture {
  const W = 2048, H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#cfe3f3";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#f4efe2";
  g.strokeStyle = "#8f8a7c";
  g.lineWidth = 1.5;
  for (const ring of land) {
    g.beginPath();
    ring.forEach(([lon, lat], i) => {
      const x = ((lon + 180) / 360) * W, y = ((90 - lat) / 180) * H;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.strokeStyle = "rgba(42,91,134,0.28)";
  g.lineWidth = 1.5;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * W;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * H;
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
  }
  g.strokeStyle = "#d97706";
  g.lineWidth = 6;
  g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export type IntroHandle = { dispose(): void; resize(w: number, h: number): void };

/** `onEnd(ok)` is always called later, never during this call: ok=false means no WebGL or too slow to animate. */
export function startIntro(
  canvas: HTMLCanvasElement,
  opts: { land: LonLat[][]; view: Bounds; width: number; height: number; onEnd(ok: boolean): void },
): IntroHandle {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    const id = requestAnimationFrame(() => opts.onEnd(false));
    return { resize() {}, dispose: () => cancelAnimationFrame(id) };
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(opts.width, opts.height, false);

  const { view } = opts;
  const lon0 = (view.west + view.east) / 2;
  const lat0 = (view.south + view.north) / 2;

  const SEG_X = 128, SEG_Y = 64;
  const geom = new THREE.PlaneGeometry(1, 1, SEG_X, SEG_Y);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const uv = geom.attributes.uv as THREE.BufferAttribute;
  const n = pos.count;
  const sphere = new Float32Array(n * 3), sheet = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const lon = -180 + uv.getX(i) * 360, lat = -90 + uv.getY(i) * 180;
    const l = (lon - lon0) * RAD, f = lat * RAD;
    sphere.set([Math.cos(f) * Math.sin(l), Math.sin(f), Math.cos(f) * Math.cos(l)], i * 3);
    sheet.set([l, f, 0], i * 3);
  }
  pos.array.set(sphere);
  pos.needsUpdate = true;

  const tex = texture(opts.land);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true });
  const mesh = new THREE.Mesh(geom, mat);
  const scene = new THREE.Scene();
  scene.add(mesh);

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  let aspect = opts.width / opts.height;
  // Globe frame: the sphere with a little air. Sheet frame: the view's bounds.
  const sheetFrame = () => ({
    l: (view.west - lon0) * RAD, r: (view.east - lon0) * RAD, b: view.south * RAD, t: view.north * RAD,
  });
  const globeFrame = () => {
    const h = 1.25;
    return { l: -h * aspect, r: h * aspect, b: -h, t: h };
  };

  let raf = 0, start = -1, last = 0, slow = 0, frames = 0, done = false;
  const tick = (now: number) => {
    if (start < 0) start = last = now;
    const dt = now - last;
    last = now;
    if (frames < 20) {
      frames++;
      if (frames > 3 && dt > 45) slow++;
      if (slow > 8) return finish(false);
    }
    const t = (now - start) / 1000;
    const spin = easeOut(t / SPIN);
    const m = ease((t - SPIN - HOLD) / MORPH);

    // Spin in from the east and tilt the view's latitude to face the camera.
    mesh.rotation.y = (1 - spin) * -2.4 * (1 - m);
    mesh.rotation.x = lat0 * RAD * (1 - m);
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length; i++) arr[i] = sphere[i] + (sheet[i] - sphere[i]) * m;
    pos.needsUpdate = true;

    const a = globeFrame(), b = sheetFrame();
    cam.left = a.l + (b.l - a.l) * m;
    cam.right = a.r + (b.r - a.r) * m;
    cam.bottom = a.b + (b.b - a.b) * m;
    cam.top = a.t + (b.t - a.t) * m;
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);

    if (t >= INTRO_SECONDS) return finish(true);
    raf = requestAnimationFrame(tick);
  };
  const finish = (ok: boolean) => {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    opts.onEnd(ok);
  };
  raf = requestAnimationFrame(tick);

  return {
    resize(w, h) {
      aspect = w / h;
      renderer.setSize(w, h, false);
    },
    dispose() {
      done = true;
      cancelAnimationFrame(raf);
      geom.dispose();
      mat.dispose();
      tex.dispose();
      renderer.dispose();
    },
  };
}
