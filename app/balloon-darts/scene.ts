/*
 * The 3D fair booth: a plywood board of glossy balloons under a striped
 * awning, a marquee sign with chasing bulbs, bunting with lights, and a
 * night fair (ferris wheel, bokeh) glowing behind. Not a React component:
 * the app creates one controller, hands it the board, and feeds it the
 * pointer. Everything the child touches (the dart, the pops) answers in
 * here; what was won is reported back through callbacks.
 *
 * The look is "toy", not realistic: soft clearcoat plastic for balloons,
 * chunky rounded shapes, warm tungsten key light, and an environment map so
 * every balloon has the bright window highlight that makes it read as round.
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Balloon } from "./board";
import { BOARD } from "./boardArea";
import {
  DART_START,
  assist,
  isThrow,
  launchFor,
  positionAt,
  velocityAt,
  type Launch,
  type Swipe,
} from "./throwModel";

export type Difficulty = "easy" | "normal" | "hard";

/** Plane the balloon centres sit on; the hit test happens here. */
const BALLOON_Z = 0.72;
const BOARD_FRONT = 0;

export type SceneOptions = {
  reducedMotion: boolean;
  onPop: (index: number) => void;
  onMiss: (kind: "board" | "out") => void;
  onThrow: (power: number) => void;
  onStick: () => void;
};

export type BalloonScene = {
  canvas: HTMLCanvasElement;
  setSize(width: number, height: number): void;
  setBoard(balloons: Balloon[], radius: number, difficulty: Difficulty, popped: Set<number>): void;
  setDifficulty(d: Difficulty): void;
  /** Pointer in NDC (-1..1, y up). Returns false when no dart is ready. */
  grab(nx: number, ny: number): boolean;
  drag(nx: number, ny: number): void;
  release(swipe: Swipe): boolean;
  cancel(): void;
  clearDarts(): void;
  isReady(): boolean;
  dispose(): void;
};

/* ---------- textures drawn on canvases (no image files to load) ---------- */

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function plywoodTexture() {
  const r = seeded(11);
  return canvasTexture(1024, 600, (g) => {
    const base = g.createLinearGradient(0, 0, 0, 600);
    base.addColorStop(0, "#F1C48D");
    base.addColorStop(1, "#E0A86C");
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 600);
    // Grain: long wavy strokes, a few darker bands.
    for (let i = 0; i < 120; i++) {
      const y0 = r() * 600;
      g.strokeStyle = `rgba(${120 + r() * 30},${62 + r() * 20},${22},${0.05 + r() * 0.12})`;
      g.lineWidth = 0.8 + r() * 3.5;
      g.beginPath();
      for (let x = -20; x <= 1044; x += 24) {
        const y = y0 + Math.sin(x * 0.006 + i) * 6 + Math.sin(x * 0.021 + i * 3) * 2;
        if (x === -20) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    // Knots.
    for (let i = 0; i < 4; i++) {
      const x = 80 + r() * 860;
      const y = 60 + r() * 480;
      for (let k = 6; k > 0; k--) {
        g.strokeStyle = `rgba(110,58,20,${0.08 + k * 0.02})`;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(x, y, k * 7, k * 3, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // Old dart holes from every fair night before this one.
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(70,36,12,${0.25 + r() * 0.35})`;
      g.beginPath();
      g.arc(r() * 1024, r() * 600, 1 + r() * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    const vig = g.createRadialGradient(512, 300, 200, 512, 300, 620);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(80,40,10,0.28)");
    g.fillStyle = vig;
    g.fillRect(0, 0, 1024, 600);
  });
}

function stripeTexture(scalloped: boolean) {
  const W = 1024;
  const H = scalloped ? 160 : 256;
  return canvasTexture(W, H, (g) => {
    const n = 16;
    const sw = W / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? "#FFF3DC" : "#E3263F";
      g.fillRect(i * sw, 0, sw, H);
    }
    // Soft fold shading so the cloth reads as cloth.
    for (let i = 0; i < n; i++) {
      const sh = g.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
      sh.addColorStop(0, "rgba(0,0,0,0.10)");
      sh.addColorStop(0.5, "rgba(255,255,255,0.06)");
      sh.addColorStop(1, "rgba(0,0,0,0.12)");
      g.fillStyle = sh;
      g.fillRect(i * sw, 0, sw, H);
    }
    if (scalloped) {
      g.fillStyle = "#F4B23A";
      g.fillRect(0, 0, W, 16);
      g.globalCompositeOperation = "destination-out";
      const r = sw / 2;
      for (let i = 0; i < n; i++) {
        g.beginPath();
        g.arc(i * sw + r, H + r * 0.35, r * 0.98, Math.PI, 0);
        g.lineTo(i * sw + sw, H);
        g.lineTo(i * sw, H);
        g.fill();
      }
      g.globalCompositeOperation = "source-over";
    } else {
      g.fillStyle = "#F4B23A";
      g.fillRect(0, 0, W, 22);
      g.fillStyle = "rgba(0,0,0,0.18)";
      g.fillRect(0, 22, W, 6);
    }
  });
}

function drawSign(g: CanvasRenderingContext2D) {
  {
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, "#C8102E");
    grd.addColorStop(1, "#8E0B22");
    g.fillStyle = grd;
    g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = "#FFD15C";
    g.lineWidth = 10;
    g.strokeRect(26, 26, 972, 204);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 150px Anuphan, Sarabun, sans-serif";
    g.lineJoin = "round";
    g.lineWidth = 22;
    g.strokeStyle = "#5A0614";
    g.strokeText("ปาโป่ง", 512, 140);
    g.lineWidth = 8;
    g.strokeStyle = "#FFC83A";
    g.strokeText("ปาโป่ง", 512, 140);
    g.fillStyle = "#FFF6E0";
    g.fillText("ปาโป่ง", 512, 140);
    // Stars either side.
    for (const x of [170, 854]) {
      g.save();
      g.translate(x, 128);
      g.fillStyle = "#FFD15C";
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rr = i % 2 ? 22 : 52;
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      g.closePath();
      g.fill();
      g.restore();
    }
  }
}

function signTexture() {
  const tex = canvasTexture(1024, 256, drawSign);
  // The Thai display face may still be loading; redraw once it is in.
  document.fonts?.load("700 150px Anuphan", "ปาโป่ง").then(() => {
    const c = tex.image as HTMLCanvasElement;
    drawSign(c.getContext("2d")!);
    tex.needsUpdate = true;
  }).catch(() => {});
  return tex;
}

function glowTexture() {
  return canvasTexture(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.25, "rgba(255,255,255,0.55)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  });
}

/* ---------------------------- models ---------------------------- */

/** A unit balloon: egg body, pinched bottom, and a little knot. */
function balloonGeometry() {
  const pts: THREE.Vector2[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const th = (Math.PI * i) / N;
    const y = -Math.cos(th) * 1.18;
    const lower = Math.max(0, -Math.cos(th));
    const r = Math.sin(th) * (1 - 0.28 * Math.pow(lower, 1.6));
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), y));
  }
  const body = new THREE.LatheGeometry(pts, 48);
  body.computeVertexNormals();
  return body;
}

function knotGeometry() {
  const pts = [
    new THREE.Vector2(0.0001, -1.36),
    new THREE.Vector2(0.11, -1.33),
    new THREE.Vector2(0.06, -1.24),
    new THREE.Vector2(0.03, -1.16),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function makeDart(color: string) {
  const root = new THREE.Group();
  const spin = new THREE.Group();
  root.add(spin);
  const metal = new THREE.MeshStandardMaterial({ color: 0xd9dde6, metalness: 0.95, roughness: 0.22 });
  const body = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
  const feather = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.5,
    sheen: 1,
    sheenColor: new THREE.Color(0xffffff),
    side: THREE.DoubleSide,
  });
  const along = (geo: THREE.BufferGeometry) => geo.rotateX(Math.PI / 2);

  const tip = new THREE.Mesh(along(new THREE.ConeGeometry(0.028, 0.2, 12)), metal);
  tip.position.z = 0.42;
  const barrel = new THREE.Mesh(along(new THREE.CylinderGeometry(0.055, 0.04, 0.32, 16)), metal);
  barrel.position.z = 0.17;
  const grip = new THREE.Mesh(along(new THREE.CylinderGeometry(0.062, 0.062, 0.12, 16)), body);
  grip.position.z = 0.15;
  const shaft = new THREE.Mesh(along(new THREE.CylinderGeometry(0.026, 0.022, 0.42, 10)), body);
  shaft.position.z = -0.17;
  spin.add(tip, barrel, grip, shaft);

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.2, -0.06);
  shape.quadraticCurveTo(0.22, -0.2, 0.16, -0.3);
  shape.lineTo(0, -0.26);
  shape.closePath();
  const flightGeo = new THREE.ShapeGeometry(shape);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(flightGeo, feather);
    // Shape is drawn in XY; stand it along the shaft (−z is the tail).
    f.rotation.x = -Math.PI / 2;
    const holder = new THREE.Group();
    holder.add(f);
    holder.position.z = -0.12;
    holder.rotation.z = (i * Math.PI * 2) / 3;
    spin.add(holder);
  }
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return { root, spin };
}

/* ---------------------------- scene ---------------------------- */

type BalloonView = {
  data: Balloon;
  group: THREE.Group;
  mat: THREE.MeshPhysicalMaterial;
  alive: boolean;
  /** Seconds since popped, for the pop flash; -1 while whole. */
  popT: number;
};

type Particle = {
  mesh: THREE.Mesh;
  v: THREE.Vector3;
  spin: THREE.Vector3;
  life: number;
  max: number;
  drag: number;
};

type Flight = {
  launch: Launch;
  t: number;
  prevT: number;
  /** After crossing the board: stuck in it, or flying on past. */
  state: "flying" | "stuck" | "gone";
  stuckT: number;
  hit: number;
};

const DART_COLORS = ["#FF3B4E", "#3F7BFF", "#22C7A9", "#FFC21A", "#8F5BFF"];

export function createBalloonScene(opts: SceneOptions): BalloonScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 80);
  const CAM_POS = new THREE.Vector3(0, 2.3, 13);
  const CAM_LOOK = new THREE.Vector3(0, 2.75, 0);
  camera.position.copy(CAM_POS);
  camera.lookAt(CAM_LOOK);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.45;
  room.dispose();
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xffe2b8, 0x2a1b5c, 0.55));
  const key = new THREE.DirectionalLight(0xffe6c4, 2.3);
  key.position.set(-3.5, 7, 9);
  key.target.position.set(0, 2.3, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 22;
  key.shadow.radius = 6;
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);
  const warm = new THREE.PointLight(0xffa24a, 14, 12, 1.6);
  warm.position.set(0, 5.6, 2.4);
  scene.add(warm);
  const rim = new THREE.DirectionalLight(0x9b8cff, 1.1);
  rim.position.set(5, 4, -3);
  scene.add(rim);

  const glowTex = glowTexture();
  const disposables: { dispose(): void }[] = [glowTex];

  /* --- night fair behind the booth --- */
  const far = new THREE.Group();
  scene.add(far);
  const bokehColors = [0xffb347, 0xff6fb5, 0x5ad1ff, 0xffe066, 0xff7a59, 0x9b8cff];
  const bokeh: { s: THREE.Sprite; base: number; ph: number }[] = [];
  const rb = seeded(5);
  for (let i = 0; i < 46; i++) {
    const m = new THREE.SpriteMaterial({
      map: glowTex,
      color: bokehColors[i % bokehColors.length],
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const s = new THREE.Sprite(m);
    const z = -6 - rb() * 12;
    s.position.set((rb() - 0.5) * 34, -1 + rb() * 6.5, z);
    const sc = 0.5 + rb() * 1.6;
    s.scale.set(sc, sc, 1);
    far.add(s);
    bokeh.push({ s, base: 0.18 + rb() * 0.3, ph: rb() * 6 });
  }
  // Ferris wheel: a ring of coloured bulbs turning slowly far off to the left.
  const wheel = new THREE.Group();
  wheel.position.set(-11.5, 4.2, -17);
  far.add(wheel);
  const spokeMat = new THREE.LineBasicMaterial({ color: 0x6c5bb8, transparent: true, opacity: 0.55 });
  const spokes: THREE.Vector3[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    spokes.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 5, Math.sin(a) * 5, 0));
  }
  const spokeGeo = new THREE.BufferGeometry().setFromPoints(spokes);
  wheel.add(new THREE.LineSegments(spokeGeo, spokeMat));
  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * 5, Math.sin(a) * 5, 0));
  }
  const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
  wheel.add(new THREE.Line(ringGeo, spokeMat));
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const m = new THREE.SpriteMaterial({
      map: glowTex,
      color: bokehColors[i % bokehColors.length],
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const s = new THREE.Sprite(m);
    s.position.set(Math.cos(a) * 5, Math.sin(a) * 5, 0);
    s.scale.set(0.55, 0.55, 1);
    wheel.add(s);
  }
  disposables.push(spokeGeo, ringGeo, spokeMat);

  /* --- the booth --- */
  const booth = new THREE.Group();
  scene.add(booth);

  const ply = plywoodTexture();
  disposables.push(ply);
  const boardMat = new THREE.MeshStandardMaterial({ map: ply, roughness: 0.82 });
  const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(BOARD.width, BOARD.height, 0.3), boardMat);
  boardMesh.position.set(0, BOARD.centerY, BOARD_FRONT - 0.15);
  boardMesh.receiveShadow = true;
  booth.add(boardMesh);

  const red = new THREE.MeshPhysicalMaterial({ color: 0xd61f3a, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf6b93b, metalness: 0.75, roughness: 0.28 });
  const frameT = 0.3;
  const frameDepth = 0.5;
  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    booth.add(m);
    return m;
  };
  const top = BOARD.centerY + BOARD.height / 2;
  const bottom = BOARD.centerY - BOARD.height / 2;
  addBox(BOARD.width + frameT * 2, frameT, frameDepth, 0, top + frameT / 2, 0.05, red);
  addBox(BOARD.width + frameT * 2, frameT, frameDepth, 0, bottom - frameT / 2, 0.05, red);
  addBox(frameT, BOARD.height, frameDepth, -BOARD.width / 2 - frameT / 2, BOARD.centerY, 0.05, red);
  addBox(frameT, BOARD.height, frameDepth, BOARD.width / 2 + frameT / 2, BOARD.centerY, 0.05, red);
  // Gold bead just inside the red frame.
  const bead = 0.06;
  addBox(BOARD.width, bead, 0.08, 0, top - bead / 2, 0.02, gold);
  addBox(BOARD.width, bead, 0.08, 0, bottom + bead / 2, 0.02, gold);
  addBox(bead, BOARD.height, 0.08, -BOARD.width / 2 + bead / 2, BOARD.centerY, 0.02, gold);
  addBox(bead, BOARD.height, 0.08, BOARD.width / 2 - bead / 2, BOARD.centerY, 0.02, gold);

  // Posts with gold collars.
  const postGeo = new THREE.CylinderGeometry(0.2, 0.22, 6.8, 24);
  const collarGeo = new THREE.TorusGeometry(0.22, 0.06, 12, 32);
  for (const x of [-4.45, 4.45]) {
    const p = new THREE.Mesh(postGeo, red);
    p.position.set(x, top + 1.2 - 3.4, 0.6);
    p.castShadow = true;
    booth.add(p);
    for (const y of [0.9, 4.75]) {
      const c = new THREE.Mesh(collarGeo, gold);
      c.rotation.x = Math.PI / 2;
      c.position.set(x, y, 0.6);
      booth.add(c);
    }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16), gold);
    ball.position.set(x, top + 1.2, 0.6);
    booth.add(ball);
  }

  // Scalloped awning valance across the top.
  const valTex = stripeTexture(true);
  disposables.push(valTex);
  const valance = new THREE.Mesh(
    new THREE.PlaneGeometry(9.3, 0.8),
    new THREE.MeshStandardMaterial({ map: valTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }),
  );
  valance.position.set(0, top + 0.5, 0.95);
  valance.rotation.x = -0.12;
  valance.castShadow = true;
  booth.add(valance);

  // Marquee sign with chasing bulbs.
  const signTex = signTexture();
  disposables.push(signTex);
  const signW = 4.4;
  const signH = 0.95;
  const signY = top + 1.3;
  const signFace = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 });
  const signMesh = new THREE.Mesh(new THREE.BoxGeometry(signW, signH, 0.22), [red, red, red, red, signFace, red]);
  signMesh.position.set(0, signY, 0.75);
  signMesh.castShadow = true;
  booth.add(signMesh);
  const bulbGeo = new THREE.SphereGeometry(0.055, 12, 8);
  const bulbMats = [0, 1, 2].map(
    () => new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffc46b, emissiveIntensity: 2 }),
  );
  const perim: [number, number][] = [];
  const stepB = 0.3;
  for (let x = -signW / 2 + 0.15; x <= signW / 2 - 0.15 + 1e-6; x += stepB) perim.push([x, signH / 2 - 0.09]);
  for (let y = signH / 2 - 0.09 - stepB; y >= -signH / 2 + 0.09; y -= stepB) perim.push([signW / 2 - 0.12, y]);
  for (let x = signW / 2 - 0.15; x >= -signW / 2 + 0.15 - 1e-6; x -= stepB) perim.push([x, -signH / 2 + 0.09]);
  for (let y = -signH / 2 + 0.09 + stepB; y <= signH / 2 - 0.09; y += stepB) perim.push([-signW / 2 + 0.12, y]);
  perim.forEach(([x, y], i) => {
    const b = new THREE.Mesh(bulbGeo, bulbMats[i % 3]);
    b.position.set(x, signY + y, 0.88);
    booth.add(b);
  });

  // Bunting with fairy lights, slung post to post in front of the board.
  const buntingY = top + 0.15;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-4.45, buntingY + 0.25, 1.7),
    new THREE.Vector3(0, buntingY - 0.55, 1.9),
    new THREE.Vector3(4.45, buntingY + 0.25, 1.7),
  );
  const ropeGeo = new THREE.TubeGeometry(curve, 48, 0.014, 6, false);
  const rope = new THREE.Mesh(ropeGeo, new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.9 }));
  booth.add(rope);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.17, 0);
  flagShape.lineTo(0.17, 0);
  flagShape.lineTo(0, -0.36);
  flagShape.closePath();
  const flagGeo = new THREE.ShapeGeometry(flagShape);
  const flagColors = ["#FF3B4E", "#FFC21A", "#22C7A9", "#3F7BFF", "#FF6FB5", "#8F5BFF"];
  const flags: { m: THREE.Mesh; ph: number }[] = [];
  const fairy: { s: THREE.Sprite; ph: number }[] = [];
  const nFlags = 17;
  for (let i = 0; i < nFlags; i++) {
    const u = (i + 0.5) / nFlags;
    const p = curve.getPoint(u);
    const m = new THREE.Mesh(
      flagGeo,
      new THREE.MeshStandardMaterial({ color: flagColors[i % flagColors.length], side: THREE.DoubleSide, roughness: 0.7 }),
    );
    m.position.copy(p);
    m.castShadow = true;
    booth.add(m);
    flags.push({ m, ph: i * 0.7 });
    // A warm bulb between each pair of flags.
    const q = curve.getPoint(i / nFlags);
    const bulb = new THREE.Mesh(bulbGeo, bulbMats[i % 3]);
    bulb.position.copy(q);
    booth.add(bulb);
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: 0xffb35c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    s.position.copy(q);
    s.scale.set(0.45, 0.45, 1);
    booth.add(s);
    fairy.push({ s, ph: i * 1.3 });
  }
  disposables.push(ropeGeo, flagGeo, bulbGeo);

  // Counter in front, where the dart waits.
  const skirtTex = stripeTexture(false);
  disposables.push(skirtTex);
  const counterTop = new THREE.MeshStandardMaterial({ color: 0xa8662f, roughness: 0.6 });
  const skirt = new THREE.MeshStandardMaterial({ map: skirtTex, roughness: 0.85 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(12, 1.4, 0.5), [counterTop, counterTop, counterTop, counterTop, skirt, counterTop]);
  counter.position.set(0, 0.0, DART_START.z + 0.35);
  counter.receiveShadow = true;
  booth.add(counter);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.08, 0.6), gold);
  lip.position.set(0, 0.74, DART_START.z + 0.35);
  booth.add(lip);

  /* --- balloons --- */
  const balloonGeo = balloonGeometry();
  const knotGeo = knotGeometry();
  disposables.push(balloonGeo, knotGeo);
  const balloonGroup = new THREE.Group();
  scene.add(balloonGroup);
  let views: BalloonView[] = [];
  let radius = 0.5;
  let difficulty: Difficulty = "normal";

  function balloonMaterial(color: string, isGold: boolean) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: isGold ? 0.2 : 0.38,
      metalness: isGold ? 0.7 : 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: isGold ? 1.3 : 0.55,
    });
  }

  function clearBalloons() {
    for (const v of views) {
      balloonGroup.remove(v.group);
      v.mat.dispose();
    }
    views = [];
  }

  function sizeFor(d: Difficulty) {
    return d === "hard" ? radius * 0.78 : radius;
  }

  function balloonPos(v: BalloonView, time: number, out = new THREE.Vector3()) {
    const b = v.data;
    const calm = opts.reducedMotion ? 0.25 : 1;
    const bob = Math.sin(time * 1.25 + b.phase) * 0.05 * calm;
    const sway = difficulty === "hard" ? Math.sin(time * 0.75 + b.phase * 1.7) * Math.min(0.45, radius * 0.9) : 0;
    return out.set(b.x + sway, b.y + bob, BALLOON_Z);
  }

  /* --- darts --- */
  let dartIdx = 0;
  const newDart = () => {
    const d = makeDart(DART_COLORS[dartIdx++ % DART_COLORS.length]);
    scene.add(d.root);
    return d;
  };
  let ready: ReturnType<typeof makeDart> | null = newDart();
  let readyAppear = 1;
  let holding = false;
  const hold = new THREE.Vector3(DART_START.x, DART_START.y, DART_START.z);
  const holdTarget = hold.clone();
  let flight: (Flight & { dart: ReturnType<typeof makeDart> }) | null = null;
  const stuck: { dart: ReturnType<typeof makeDart>; wob: number; base: THREE.Quaternion }[] = [];

  function disposeObject(o: THREE.Object3D) {
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat.dispose();
      }
    });
  }

  /* --- particles --- */
  const particles: Particle[] = [];
  const shardGeo = new THREE.PlaneGeometry(0.24, 0.15);
  const confettiGeo = new THREE.PlaneGeometry(0.11, 0.17);
  disposables.push(shardGeo, confettiGeo);
  const flashes: { s: THREE.Sprite; t: number }[] = [];
  let shake = 0;

  function spawnPop(at: THREE.Vector3, color: string, isGold: boolean) {
    const rp = Math.random;
    for (let i = 0; i < 14; i++) {
      const shardMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, side: THREE.DoubleSide, transparent: true });
      const mesh = new THREE.Mesh(shardGeo, shardMat);
      mesh.position.copy(at);
      const dir = new THREE.Vector3(rp() - 0.5, rp() - 0.3, (rp() - 0.2) * 0.8).normalize();
      particles.push({
        mesh,
        v: dir.multiplyScalar(2.5 + rp() * 3),
        spin: new THREE.Vector3(rp() * 14, rp() * 14, rp() * 14),
        life: 0,
        max: 0.7 + rp() * 0.4,
        drag: 2.2,
      });
      scene.add(mesh);
    }
    const n = isGold ? 170 : 90;
    const palette = isGold ? ["#FFD15C", "#FFF1B8", "#FFB000", "#FF6FB5", "#5AD1FF"] : [color, "#FFF3DC", "#FFC21A", "#22C7A9", "#FF6FB5"];
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: palette[i % palette.length],
        side: THREE.DoubleSide,
        transparent: true,
        metalness: isGold ? 0.5 : 0,
        roughness: 0.4,
      });
      const mesh = new THREE.Mesh(confettiGeo, mat);
      mesh.position.copy(at);
      const a = rp() * Math.PI * 2;
      const up = 2 + rp() * (isGold ? 6 : 4.2);
      const out = 1.4 + rp() * (isGold ? 4.2 : 3.2);
      particles.push({
        mesh,
        v: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out * 0.5 + 1.2),
        spin: new THREE.Vector3(rp() * 10, rp() * 10, rp() * 10),
        life: 0,
        max: 1.4 + rp() * 1.1,
        drag: 1.6,
      });
      scene.add(mesh);
    }
    const flash = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: isGold ? 0xffe08a : 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    flash.position.copy(at);
    scene.add(flash);
    flashes.push({ s: flash, t: 0 });
    shake = isGold ? 0.12 : 0.06;
  }

  /* --- input --- */
  const raycaster = new THREE.Raycaster();
  const dartPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -DART_START.z);
  const tmpV = new THREE.Vector3();
  function pointerToHold(nx: number, ny: number) {
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    if (raycaster.ray.intersectPlane(dartPlane, tmpV)) {
      holdTarget.set(
        THREE.MathUtils.clamp(tmpV.x, -2.2, 2.2),
        THREE.MathUtils.clamp(tmpV.y, DART_START.y - 0.1, DART_START.y + 1.0),
        DART_START.z,
      );
    }
  }

  /* --- loop --- */
  const clock = new THREE.Clock();
  let time = 0;
  let raf = 0;
  let disposed = false;
  const lookTmp = new THREE.Vector3();
  const posTmp = new THREE.Vector3();

  function aimDartIdle(d: ReturnType<typeof makeDart>, pos: THREE.Vector3, lift: number) {
    d.root.position.copy(pos);
    // Point up the alley at the board, tilting as it is pulled sideways.
    lookTmp.set(pos.x * 0.5, pos.y + 2.4 + lift, pos.z - 6);
    d.root.lookAt(lookTmp);
  }

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 1 / 30);
    time += dt;

    // Ambient life.
    wheel.rotation.z += dt * 0.08;
    for (const b of bokeh) (b.s.material as THREE.SpriteMaterial).opacity = b.base + Math.sin(time * 0.8 + b.ph) * 0.08;
    const chase = Math.floor(time * 4) % 3;
    bulbMats.forEach((m, i) => (m.emissiveIntensity = i === chase ? 3.2 : 1.1));
    for (const f of flags) f.m.rotation.x = Math.sin(time * 1.6 + f.ph) * (opts.reducedMotion ? 0.03 : 0.14);
    for (const f of fairy) (f.s.material as THREE.SpriteMaterial).opacity = 0.45 + Math.sin(time * 2 + f.ph) * 0.12;

    // Balloons.
    for (const v of views) {
      if (!v.alive) continue;
      balloonPos(v, time, posTmp);
      v.group.position.copy(posTmp);
      v.group.rotation.z = Math.sin(time * 0.9 + v.data.phase) * (opts.reducedMotion ? 0.01 : 0.06);
    }

    // The dart waiting on the counter (or in the child's hand).
    if (ready) {
      readyAppear = Math.min(1, readyAppear + dt * 3);
      const s = 0.4 + 0.6 * readyAppear;
      ready.root.scale.setScalar(s * 1.7);
      if (!holding) holdTarget.set(DART_START.x, DART_START.y + Math.sin(time * 2.2) * 0.03, DART_START.z);
      hold.lerp(holdTarget, Math.min(1, dt * (holding ? 22 : 8)));
      aimDartIdle(ready, hold, holding ? 0.6 : 0);
    }

    // The dart in the air.
    if (flight) {
      const f = flight;
      if (f.state === "flying") {
        f.t += dt;
        const p = positionAt(f.launch, f.t);
        const v = velocityAt(f.launch, f.t);
        f.dart.root.position.set(p.x, p.y, p.z);
        lookTmp.set(p.x + v.x, p.y + v.y, p.z + v.z);
        f.dart.root.lookAt(lookTmp);
        f.dart.spin.rotation.z += dt * 18;
        // Grow a little on the way so a dart stuck in the far board still reads.
        const k = Math.min(1, f.t / f.launch.t);
        f.dart.root.scale.setScalar(1.7 + k * 0.9);

        // Sweep the tip along this frame's stretch of the arc and test it
        // against each balloon as a solid egg, so whatever looks like it
        // touched a balloon pops it, even low on the board where the
        // camera sees the dart pass in front of a balloon's lower half.
        const scale = f.dart.root.scale.x;
        const tipLen = 0.5 * scale;
        if (f.hit < 0) {
          const r = sizeFor(difficulty);
          const tol = difficulty === "easy" ? 1.15 : difficulty === "hard" ? 0.95 : 1.05;
          const SUB = 4;
          for (let s = 1; s <= SUB && f.hit < 0; s++) {
            const ts = f.prevT + ((f.t - f.prevT) * s) / SUB;
            const q = positionAt(f.launch, ts);
            const w = velocityAt(f.launch, ts);
            const wl = Math.hypot(w.x, w.y, w.z) || 1;
            const tx = q.x + (w.x / wl) * tipLen;
            const ty = q.y + (w.y / wl) * tipLen;
            const tz = q.z + (w.z / wl) * tipLen;
            if (tz > BALLOON_Z + r * 1.2) continue;
            let best = Infinity;
            views.forEach((bv, i) => {
              if (!bv.alive) return;
              balloonPos(bv, time, posTmp);
              const dx = (tx - posTmp.x) / (r * tol);
              const dy = (ty - posTmp.y) / (r * 1.18 * tol);
              const dz = (tz - posTmp.z) / (r * tol);
              const d = dx * dx + dy * dy + dz * dz;
              if (d <= 1 && d < best) {
                best = d;
                f.hit = i;
              }
            });
          }
          if (f.hit >= 0) {
            const bv = views[f.hit];
            bv.alive = false;
            balloonPos(bv, time, posTmp);
            bv.group.visible = false;
            spawnPop(posTmp.clone(), bv.data.color, bv.data.item.gold);
            opts.onPop(f.hit);
          }
        }
        f.prevT = f.t;

        const vl = Math.hypot(v.x, v.y, v.z) || 1;
        // Let the tip sink a little into the wood so the dart looks stuck.
        const tipZ = p.z + (v.z / vl) * tipLen + 0.12;
        const onBoard =
          Math.abs(p.x) <= BOARD.width / 2 + frameT &&
          p.y >= bottom - frameT &&
          p.y <= top + frameT;
        const onSign = Math.abs(p.x) <= signW / 2 && Math.abs(p.y - signY) <= signH / 2;
        if (tipZ <= BOARD_FRONT && onBoard) {
          f.state = "stuck";
          f.stuckT = 0;
          opts.onStick();
          if (f.hit < 0) opts.onMiss("board");
          stuck.push({ dart: f.dart, wob: 1, base: f.dart.root.quaternion.clone() });
          if (stuck.length > 14) {
            const old = stuck.shift()!;
            scene.remove(old.dart.root);
            disposeObject(old.dart.root);
          }
          flight = null;
          window.setTimeout(spawnReady, 380);
        } else if (tipZ <= 0.85 && onSign) {
          f.state = "stuck";
          opts.onStick();
          if (f.hit < 0) opts.onMiss("board");
          stuck.push({ dart: f.dart, wob: 1, base: f.dart.root.quaternion.clone() });
          flight = null;
          window.setTimeout(spawnReady, 380);
        } else if (p.y < -2.5 || p.z < -4) {
          scene.remove(f.dart.root);
          disposeObject(f.dart.root);
          if (f.hit < 0) opts.onMiss("out");
          flight = null;
          window.setTimeout(spawnReady, 200);
        }
      }
    }

    // Stuck darts quiver for a moment.
    for (const s of stuck) {
      if (s.wob <= 0) continue;
      s.wob = Math.max(0, s.wob - dt * 1.8);
      const a = Math.sin(s.wob * 40) * 0.12 * s.wob * s.wob;
      s.dart.root.quaternion.copy(s.base);
      s.dart.root.rotateX(a);
    }

    // Particles.
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      p.v.y -= 6.5 * dt;
      p.v.multiplyScalar(Math.exp(-p.drag * dt));
      p.mesh.position.addScaledVector(p.v, dt);
      p.mesh.rotation.x += p.spin.x * dt;
      p.mesh.rotation.y += p.spin.y * dt;
      p.mesh.rotation.z += p.spin.z * dt;
      const k = p.life / p.max;
      const mat = p.mesh.material as THREE.MeshStandardMaterial;
      if (k > 0.65) mat.opacity = Math.max(0, 1 - (k - 0.65) / 0.35);
      if (p.life >= p.max) {
        scene.remove(p.mesh);
        mat.dispose();
        particles.splice(i, 1);
      }
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.t += dt;
      const k = f.t / 0.32;
      const s = 0.8 + k * 3.6;
      f.s.scale.set(s, s, 1);
      (f.s.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - k);
      if (k >= 1) {
        scene.remove(f.s);
        f.s.material.dispose();
        flashes.splice(i, 1);
      }
    }

    // A little camera kick on a pop.
    if (shake > 0 && !opts.reducedMotion) {
      shake = Math.max(0, shake - dt * 0.5);
      camera.position.set(CAM_POS.x + (Math.random() - 0.5) * shake, CAM_POS.y + (Math.random() - 0.5) * shake, CAM_POS.z);
    } else camera.position.copy(CAM_POS);
    camera.lookAt(CAM_LOOK);

    renderer.render(scene, camera);
  }

  function spawnReady() {
    if (disposed || ready) return;
    ready = newDart();
    readyAppear = 0;
    hold.set(DART_START.x, DART_START.y - 0.4, DART_START.z);
    holding = false;
  }

  raf = requestAnimationFrame(frame);

  return {
    canvas,
    setSize(width, height) {
      if (width <= 0 || height <= 0) return;
      renderer.setSize(width, height, false);
      const aspect = width / height;
      camera.aspect = aspect;
      // Keep the whole booth in view on tall screens by widening vertically.
      const halfH = Math.tan(THREE.MathUtils.degToRad(18)) * (16 / 9);
      camera.fov = Math.max(36, THREE.MathUtils.radToDeg(2 * Math.atan(halfH / aspect)));
      camera.updateProjectionMatrix();
    },
    setBoard(balloons, r, d, popped) {
      clearBalloons();
      radius = r;
      difficulty = d;
      const size = sizeFor(d);
      balloons.forEach((b, i) => {
        const mat = balloonMaterial(b.color, b.item.gold);
        const group = new THREE.Group();
        const body = new THREE.Mesh(balloonGeo, mat);
        const knot = new THREE.Mesh(knotGeo, mat);
        body.castShadow = true;
        knot.castShadow = true;
        group.add(body, knot);
        group.scale.setScalar(size);
        group.position.set(b.x, b.y, BALLOON_Z);
        const alive = !popped.has(i);
        group.visible = alive;
        balloonGroup.add(group);
        views.push({ data: b, group, mat, alive, popT: -1 });
      });
    },
    setDifficulty(d) {
      difficulty = d;
      const size = sizeFor(d);
      for (const v of views) v.group.scale.setScalar(size);
    },
    grab(nx, ny) {
      if (!ready || flight || readyAppear < 0.6) return false;
      holding = true;
      pointerToHold(nx, ny);
      return true;
    },
    drag(nx, ny) {
      if (holding) pointerToHold(nx, ny);
    },
    release(swipe) {
      if (!holding || !ready) return false;
      holding = false;
      if (!isThrow(swipe)) return false;
      const start = { x: hold.x, y: hold.y, z: hold.z };
      let launch = launchFor(swipe, BALLOON_Z, start);
      if (difficulty === "easy") {
        // Aim at where each balloon will be when the dart arrives.
        const arrive = time + launch.t;
        const targets = views.map((v) =>
          v.alive ? (balloonPos(v, arrive, posTmp), { x: posTmp.x, y: posTmp.y }) : { x: 1e6, y: 1e6 },
        );
        launch = assist(launch, targets, sizeFor(difficulty) * 2.4).launch;
      }
      const dart = ready;
      ready = null;
      flight = { launch, t: 0, prevT: 0, state: "flying", stuckT: 0, hit: -1, dart };
      opts.onThrow(swipe.vy);
      return true;
    },
    cancel() {
      holding = false;
    },
    clearDarts() {
      for (const s of stuck) {
        scene.remove(s.dart.root);
        disposeObject(s.dart.root);
      }
      stuck.length = 0;
    },
    isReady() {
      return !!ready && !flight;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      clearBalloons();
      for (const p of particles) scene.remove(p.mesh);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh || (o as THREE.Sprite).isSprite || (o as THREE.Line).isLine) {
          const mat = (m as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose();
        }
        if (m.isMesh) m.geometry.dispose();
      });
      for (const d of disposables) d.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
