/*
 * The 3D obstacle course: sunny sky, toy blocks over the sea, a blocky runner
 * per team. Physics lives in physics.ts; this file only draws it and runs the
 * fixed-step loop while a team has its go.
 *
 * Seen side-on from a little above, so a child always sees the next gap
 * coming, and the whole class can follow on a projector.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { platAt, seeded, spawnX, type Course, type Plat } from "./course";
import { HEIGHT, newBody, reachedPad, step, type Body, type Input } from "./physics";

export type SceneTeam = { name: string; color: string; seg: number };

export type RunEvents = {
  onJump(): void;
  onLand(): void;
  onBounce(): void;
  onFall(): void;
  onReach(): void;
};

export type ObbyScene = {
  canvas: HTMLCanvasElement;
  setSize(width: number, height: number): void;
  setCourse(course: Course): void;
  setTeams(teams: SceneTeam[]): void;
  /** Glide the camera to a team waiting on its checkpoint. */
  focusTeam(i: number): void;
  /** Slow fly-along of the whole course, for the title screen. */
  attract(): void;
  startRun(i: number, input: Input, events: RunEvents): void;
  /** Stop the runner where it is; returns whether it made the next pad. */
  stopRun(): boolean;
  cheer(i: number): void;
  sad(i: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
};

const DEPTH = 3.6;
const WATER_Y = -1.3;
const DT = 1 / 60;

const TOPS = [0x7ed957, 0xffcf3f, 0xff8fb8, 0x6cc6ff, 0xb497ff, 0xffa25a];
const SIDES = [0x4aa83a, 0xe0a420, 0xe0628f, 0x3d97d8, 0x8467d8, 0xdc7a33];

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const FONT = '"Anuphan", "Sarabun", system-ui, sans-serif';

function skyTexture() {
  return canvasTexture(16, 512, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 512);
    grd.addColorStop(0, "#3d8bff");
    grd.addColorStop(0.55, "#8fd0ff");
    grd.addColorStop(1, "#dff4ff");
    g.fillStyle = grd;
    g.fillRect(0, 0, 16, 512);
  });
}

function checkerTexture(a: string, b: string, n = 8) {
  const t = canvasTexture(256, 256, (g) => {
    const s = 256 / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? a : b;
        g.fillRect(x * s, y * s, s, s);
      }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function stripeTexture() {
  const t = canvasTexture(128, 128, (g) => {
    g.fillStyle = "#ffd23f";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#3b2a6b";
    for (let i = -128; i < 256; i += 48) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 24, 0);
      g.lineTo(i + 24 + 128, 128);
      g.lineTo(i + 128, 128);
      g.closePath();
      g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function faceTexture() {
  return canvasTexture(128, 128, (g) => {
    g.fillStyle = "#ffd9ad";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#2a2140";
    g.beginPath();
    g.ellipse(42, 56, 9, 13, 0, 0, Math.PI * 2);
    g.ellipse(86, 56, 9, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(45, 51, 3.5, 0, Math.PI * 2);
    g.arc(89, 51, 3.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#2a2140";
    g.lineWidth = 6;
    g.lineCap = "round";
    g.beginPath();
    g.arc(64, 78, 18, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
    g.fillStyle = "rgba(255,120,120,.45)";
    g.beginPath();
    g.ellipse(26, 80, 10, 6, 0, 0, Math.PI * 2);
    g.ellipse(102, 80, 10, 6, 0, 0, Math.PI * 2);
    g.fill();
  });
}

function tagTexture(text: string, color: string) {
  return canvasTexture(512, 128, (g) => {
    g.font = `700 64px ${FONT}`;
    const w = Math.min(500, g.measureText(text).width + 64);
    const x = (512 - w) / 2;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, 18, w, 92, 46);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "rgba(255,255,255,.9)";
    g.stroke();
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 68, 460);
  });
}

function flagTexture(label: string) {
  return canvasTexture(256, 160, (g) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 256, 160);
    g.fillStyle = "#ff4d6d";
    g.fillRect(0, 0, 256, 22);
    g.fillRect(0, 138, 256, 22);
    g.fillStyle = "#2a2140";
    g.font = `800 92px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, 128, 84);
  });
}

function bannerTexture() {
  return canvasTexture(1024, 192, (g) => {
    const s = 32;
    for (let y = 0; y < 192; y += s)
      for (let x = 0; x < 1024; x += s) {
        g.fillStyle = ((x + y) / s) % 2 ? "#1d1b2e" : "#ffffff";
        g.fillRect(x, y, s, s);
      }
    g.fillStyle = "#ffcf3f";
    g.beginPath();
    g.roundRect(212, 30, 600, 132, 40);
    g.fill();
    g.fillStyle = "#5a2a00";
    g.font = `800 96px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("🏁 เส้นชัย", 512, 100);
  });
}

/* ---------------- avatar ---------------- */

type Pose = "idle" | "run" | "air" | "cheer" | "sad";

type Avatar = {
  root: THREE.Group;
  body: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  head: THREE.Group;
  tag: THREE.Sprite;
  pose: Pose;
  poseT: number;
  phase: number;
  yaw: number;
  /** Where it walks to when idle (after a pad change). */
  home: THREE.Vector3;
  squash: number;
};

function makeAvatar(color: string, name: string, face: THREE.Texture, shared: { dispose(): void }[]): Avatar {
  const col = new THREE.Color(color);
  const mat = (c: THREE.ColorRepresentation, rough = 0.55) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough });
    shared.push(m);
    return m;
  };
  const box = (w: number, h: number, d: number, r: number) => {
    const g = new RoundedBoxGeometry(w, h, d, 3, r);
    shared.push(g);
    return g;
  };
  const shirt = mat(col);
  const pants = mat(0x2b3a67);
  const skin = mat(0xffd2a1);
  const shoe = mat(0xffffff, 0.4);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => {
    const x = new THREE.Mesh(g, m);
    x.castShadow = true;
    return x;
  };

  const leg = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.15, 0.64, 0);
    const l = mesh(box(0.26, 0.52, 0.3, 0.07), pants);
    l.position.y = -0.27;
    const s = mesh(box(0.28, 0.14, 0.36, 0.05), shoe);
    s.position.set(0, -0.56, 0.03);
    pivot.add(l, s);
    body.add(pivot);
    return pivot;
  };
  const legL = leg(-1);
  const legR = leg(1);

  const torso = mesh(box(0.66, 0.62, 0.38, 0.1), shirt);
  torso.position.y = 0.94;
  body.add(torso);
  // A white stripe across the shirt so teams read even when small.
  const stripe = mesh(box(0.68, 0.1, 0.4, 0.03), mat(0xffffff, 0.5));
  stripe.position.y = 0.98;
  body.add(stripe);

  const arm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.45, 1.18, 0);
    const a = mesh(box(0.22, 0.46, 0.24, 0.07), shirt);
    a.position.y = -0.2;
    const h = mesh(box(0.2, 0.16, 0.22, 0.06), skin);
    h.position.y = -0.5;
    pivot.add(a, h);
    body.add(pivot);
    return pivot;
  };
  const armL = arm(-1);
  const armR = arm(1);

  const head = new THREE.Group();
  head.position.y = 1.25;
  const faceMat = new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 });
  shared.push(faceMat);
  // Box faces: +x, -x, +y, -y, +z (front), -z
  const headMesh = mesh(new THREE.BoxGeometry(0.46, 0.44, 0.44), [skin, skin, skin, skin, faceMat, skin]);
  shared.push(headMesh.geometry);
  headMesh.position.y = 0.22;
  const cap = mesh(box(0.5, 0.14, 0.48, 0.05), shirt);
  cap.position.y = 0.48;
  const brim = mesh(box(0.42, 0.05, 0.22, 0.02), shirt);
  brim.position.set(0, 0.43, 0.3);
  head.add(headMesh, cap, brim);
  body.add(head);

  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTexture(name, color), depthTest: false, transparent: true }));
  tag.scale.set(2.0, 0.5, 1);
  tag.position.y = HEIGHT + 0.65;
  tag.renderOrder = 10;
  shared.push(tag.material, (tag.material as THREE.SpriteMaterial).map!);
  root.add(tag);

  return { root, body, legL, legR, armL, armR, head, tag, pose: "idle", poseT: 0, phase: Math.random() * 6, yaw: 0.3, home: new THREE.Vector3(), squash: 0 };
}

function animate(a: Avatar, dt: number, speed: number) {
  a.poseT += dt;
  const k = 1 - Math.exp(-dt * 14);
  const set = (g: THREE.Group, x: number, z = 0) => {
    g.rotation.x += (x - g.rotation.x) * k;
    g.rotation.z += (z - g.rotation.z) * k;
  };
  let bodyY = 0;
  let headX = 0;
  switch (a.pose) {
    case "run": {
      a.phase += dt * (6 + speed * 1.6);
      const s = Math.sin(a.phase);
      set(a.legL, s * 0.95);
      set(a.legR, -s * 0.95);
      set(a.armL, -s * 0.9);
      set(a.armR, s * 0.9);
      bodyY = Math.abs(Math.cos(a.phase)) * 0.08;
      break;
    }
    case "air":
      set(a.legL, -0.7);
      set(a.legR, 0.5);
      set(a.armL, -2.6, -0.3);
      set(a.armR, -2.6, 0.3);
      break;
    case "cheer": {
      const s = Math.sin(a.poseT * 12);
      set(a.legL, 0);
      set(a.legR, 0);
      set(a.armL, -2.9 + s * 0.3, -0.4);
      set(a.armR, -2.9 - s * 0.3, 0.4);
      bodyY = Math.abs(Math.sin(a.poseT * 6)) * 0.45;
      break;
    }
    case "sad":
      set(a.legL, 0);
      set(a.legR, 0);
      set(a.armL, 0.15, 0.05);
      set(a.armR, 0.15, -0.05);
      headX = 0.45;
      bodyY = -0.04;
      break;
    default: {
      a.phase += dt * 2;
      set(a.legL, 0);
      set(a.legR, 0);
      set(a.armL, Math.sin(a.phase) * 0.08, -0.08);
      set(a.armR, -Math.sin(a.phase) * 0.08, 0.08);
      bodyY = Math.sin(a.phase) * 0.015;
    }
  }
  a.head.rotation.x += (headX - a.head.rotation.x) * k;
  a.body.position.y += (bodyY - a.body.position.y) * k;
  // Squash on landing and bounce, springing back.
  a.squash *= Math.exp(-dt * 9);
  const sq = a.squash * Math.cos(a.poseT * 30);
  a.body.scale.set(1 + sq * 0.25, 1 - sq * 0.3, 1 + sq * 0.25);
  // Turn smoothly; most of the time half towards the camera.
  let d = a.yaw - a.root.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  a.root.rotation.y += d * (1 - Math.exp(-dt * 10));
}

/* ---------------- particles ---------------- */

type Bit = { m: THREE.Mesh; v: THREE.Vector3; spin: THREE.Vector3; life: number; max: number; gravity: number; grow: number };

/* ---------------- scene ---------------- */

export function createObbyScene(opts: { reducedMotion: boolean }): ObbyScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none";

  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  const scene = new THREE.Scene();
  scene.background = keep(skyTexture());
  scene.fog = new THREE.Fog(0xcfeeff, 30, 85);
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 160);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = keep(pmrem.fromScene(room, 0.04).texture);
  scene.environmentIntensity = 0.35;
  room.dispose();
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xdff3ff, 0x6fa86a, 1.1));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 10, bottom: -10, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  /* --- sea --- */
  const seaGeo = keep(new THREE.PlaneGeometry(260, 80, 90, 28));
  seaGeo.rotateX(-Math.PI / 2);
  const seaBase = Float32Array.from(seaGeo.attributes.position.array as Float32Array);
  const sea = new THREE.Mesh(
    seaGeo,
    keep(new THREE.MeshStandardMaterial({ color: 0x2fb2ee, roughness: 0.18, metalness: 0.05, flatShading: true, transparent: true, opacity: 0.94 })),
  );
  sea.position.set(60, WATER_Y, -10);
  sea.receiveShadow = true;
  scene.add(sea);

  /* --- far scenery: clouds and little islands --- */
  const scenery = new THREE.Group();
  scene.add(scenery);
  const cloudMat = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 }));
  const puff = keep(new THREE.IcosahedronGeometry(1, 2));
  const clouds: THREE.Group[] = [];
  const rs = seeded(11);
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    const n = 3 + Math.floor(rs() * 3);
    for (let k = 0; k < n; k++) {
      const p = new THREE.Mesh(puff, cloudMat);
      p.position.set(k * 1.3 - n * 0.6, rs() * 0.5, rs() * 0.6);
      p.scale.setScalar(0.9 + rs() * 0.9);
      c.add(p);
    }
    c.position.set(-20 + i * 11 + rs() * 6, 8 + rs() * 7, -24 - rs() * 14);
    c.scale.setScalar(1 + rs());
    scenery.add(c);
    clouds.push(c);
  }
  const islandTop = keep(new THREE.MeshStandardMaterial({ color: 0x79cf5a, roughness: 0.9, flatShading: true }));
  const islandRock = keep(new THREE.MeshStandardMaterial({ color: 0xc89b6d, roughness: 1, flatShading: true }));
  const trunkMat = keep(new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 1 }));
  const leafMat = keep(new THREE.MeshStandardMaterial({ color: 0x3fae4f, roughness: 0.9, flatShading: true }));
  const rockGeo = keep(new THREE.ConeGeometry(1, 1.6, 7));
  const topGeo = keep(new THREE.CylinderGeometry(1, 1, 0.35, 7));
  const trunkGeo = keep(new THREE.CylinderGeometry(0.12, 0.16, 1.2, 6));
  const leafGeo = keep(new THREE.ConeGeometry(0.7, 1.4, 6));
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const r = 2 + rs() * 3;
    const rock = new THREE.Mesh(rockGeo, islandRock);
    rock.rotation.x = Math.PI;
    rock.scale.set(r, r * 0.9, r);
    rock.position.y = -r * 0.7;
    const top = new THREE.Mesh(topGeo, islandTop);
    top.scale.set(r, 1, r);
    g.add(rock, top);
    for (let k = 0; k < 2 + Math.floor(rs() * 3); k++) {
      const tr = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.6;
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.y = 1.6;
      tr.add(trunk, leaf);
      tr.position.set((rs() - 0.5) * r * 1.2, 0, (rs() - 0.5) * r * 1.2);
      g.add(tr);
    }
    g.position.set(-10 + i * 14 + rs() * 8, 1 + rs() * 6, -20 - rs() * 18);
    scenery.add(g);
  }

  /* --- course meshes --- */
  const course3d = new THREE.Group();
  scene.add(course3d);
  const courseDisposables: { dispose(): void }[] = [];
  type PlatView = { plat: Plat; group: THREE.Group; spring?: THREE.Mesh; springT: number };
  let platViews: PlatView[] = [];
  let flags: { pole: THREE.Group; seg: number }[] = [];
  let course: Course | null = null;

  const topMats = TOPS.map((c) => keep(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })));
  const sideMats = SIDES.map((c) => keep(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })));
  const padTex = keep(checkerTexture("#ffffff", "#e8eefc"));
  const stripeTex = keep(stripeTexture());
  const padTop = keep(new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.4 }));
  const padSide = keep(new THREE.MeshStandardMaterial({ color: 0x8aa0c8, roughness: 0.7 }));
  const finishTop = keep(new THREE.MeshStandardMaterial({ color: 0xffd24a, roughness: 0.35, metalness: 0.15 }));
  const moverTop = keep(new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.45 }));
  const moverSide = keep(new THREE.MeshStandardMaterial({ color: 0x7a5be0, roughness: 0.6 }));
  const springMat = keep(new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.3, emissive: 0xff4fa3, emissiveIntensity: 0.25 }));
  const poleMat = keep(new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.3, metalness: 0.4 }));
  const goldMat = keep(new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.3, metalness: 0.5 }));

  function clearCourse() {
    for (const c of [...course3d.children]) course3d.remove(c);
    courseDisposables.splice(0).forEach((d) => d.dispose());
    platViews = [];
    flags = [];
  }

  function buildCourseMeshes(c: Course) {
    clearCourse();
    const cd = <T extends { dispose(): void }>(x: T) => {
      courseDisposables.push(x);
      return x;
    };
    for (const p of c.plats) {
      const g = new THREE.Group();
      const w = p.x1 - p.x0;
      const thin = !!p.move;
      const renderBottom = thin ? p.top - 0.55 : WATER_Y - 2;
      const capH = 0.28;
      const bodyH = Math.max(0.2, p.top - capH - renderBottom);
      let top: THREE.Material = topMats[p.tint];
      let side: THREE.Material = sideMats[p.tint];
      if (p.kind === "pad") [top, side] = [padTop, padSide];
      if (p.kind === "finish") [top, side] = [finishTop, padSide];
      if (p.move) [top, side] = [moverTop, moverSide];
      if (p.kind === "bounce") top = sideMats[p.tint];
      const body = new THREE.Mesh(cd(new RoundedBoxGeometry(w, bodyH, DEPTH, 2, 0.12)), side);
      body.position.set(w / 2, renderBottom + bodyH / 2 - p.top, 0);
      const capGeo = cd(new RoundedBoxGeometry(w + 0.08, capH, DEPTH + 0.08, 2, 0.1));
      if (p.kind === "pad" || p.move) {
        const uv = capGeo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / 1.6), uv.getY(i) * (DEPTH / 1.6));
      }
      const cap = new THREE.Mesh(capGeo, top);
      cap.position.set(w / 2, -capH / 2, 0);
      body.castShadow = cap.castShadow = true;
      body.receiveShadow = cap.receiveShadow = true;
      g.add(body, cap);
      const view: PlatView = { plat: p, group: g, springT: 9 };
      if (p.kind === "bounce") {
        cap.position.y -= 0.22;
        body.position.y -= 0.22;
        const spring = new THREE.Mesh(cd(new THREE.CylinderGeometry(w * 0.36, w * 0.4, 0.24, 24)), springMat);
        spring.position.set(w / 2, -0.12, 0);
        spring.castShadow = true;
        g.add(spring);
        view.spring = spring;
      }
      g.position.set(p.x0, p.top, 0);
      course3d.add(g);
      platViews.push(view);
    }

    c.pads.forEach((pad, seg) => {
      if (pad.kind === "finish") {
        const arch = new THREE.Group();
        const w = pad.x1 - pad.x0;
        const legGeo = cd(new THREE.CylinderGeometry(0.16, 0.16, 4.2, 12));
        // A gate at the back edge of the finish, facing the camera so the
        // text stays readable.
        const zBack = -DEPTH / 2 + 0.25;
        for (const x of [0.6, 5.4]) {
          const leg = new THREE.Mesh(legGeo, goldMat);
          leg.position.set(x, 2.1, zBack);
          leg.castShadow = true;
          arch.add(leg);
        }
        const banner = new THREE.Mesh(
          cd(new THREE.PlaneGeometry(5.4, 1.1)),
          cd(new THREE.MeshStandardMaterial({ map: cd(bannerTexture()), roughness: 0.5, side: THREE.DoubleSide })),
        );
        banner.position.set(3.0, 4.0, zBack);
        arch.add(banner);
        // trophy
        const cup = new THREE.Group();
        const bowl = new THREE.Mesh(cd(new THREE.CylinderGeometry(0.5, 0.25, 0.7, 20, 1, true)), goldMat);
        bowl.position.y = 1.0;
        const stem = new THREE.Mesh(cd(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 10)), goldMat);
        stem.position.y = 0.45;
        const base = new THREE.Mesh(cd(new RoundedBoxGeometry(0.6, 0.2, 0.6, 2, 0.05)), goldMat);
        base.position.y = 0.1;
        cup.add(bowl, stem, base);
        cup.position.set(w - 1.6, 0, -1.0);
        cup.scale.setScalar(1.3);
        cup.traverse((o) => ((o as THREE.Mesh).castShadow = true));
        arch.add(cup);
        arch.position.set(pad.x0, pad.top, 0);
        course3d.add(arch);
        flags.push({ pole: cup, seg });
        return;
      }
      if (seg === 0) return;
      const pole = new THREE.Group();
      const stick = new THREE.Mesh(cd(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8)), poleMat);
      stick.position.y = 1.3;
      stick.castShadow = true;
      const flag = new THREE.Mesh(
        cd(new THREE.PlaneGeometry(1.1, 0.7, 8, 1)),
        cd(new THREE.MeshStandardMaterial({ map: cd(flagTexture(String(seg))), side: THREE.DoubleSide, roughness: 0.6 })),
      );
      flag.position.set(0.58, 2.2, 0);
      flag.castShadow = true;
      pole.add(stick, flag);
      pole.position.set(pad.x0 + 0.5, pad.top, -DEPTH / 2 + 0.35);
      course3d.add(pole);
      flags.push({ pole, seg });
    });
  }

  /* --- avatars --- */
  const faceTex = keep(faceTexture());
  let avatars: Avatar[] = [];
  let avatarDisposables: { dispose(): void }[] = [];
  let teams: SceneTeam[] = [];

  // The team whose turn it is stands at the front edge, so no one hides it;
  // the others wait further back.
  let active = -1;
  const laneZ = (i: number, n: number) => {
    if (active < 0) return n <= 1 ? 0 : (i - (n - 1) / 2) * 0.78;
    if (i === active) return 1.15;
    const others = n - 1;
    const k = i < active ? i : i - 1;
    return others <= 1 ? -0.7 : -1.35 + (k * 1.4) / (others - 1);
  };
  function setActive(i: number) {
    active = i;
    avatars.forEach((a, k) => {
      if (runner?.team === k) return;
      a.home.copy(homeOf(k));
    });
  }

  function homeOf(i: number) {
    if (!course) return new THREE.Vector3();
    const t = teams[i];
    const seg = Math.min(t.seg, course.pads.length - 1);
    const pad = course.pads[seg];
    return new THREE.Vector3(spawnX(course, seg, i, teams.length), pad.top, laneZ(i, teams.length));
  }

  function setTeams(next: SceneTeam[]) {
    const rebuild =
      next.length !== teams.length || next.some((t, i) => t.name !== teams[i]?.name || t.color !== teams[i]?.color);
    teams = next.map((t) => ({ ...t }));
    if (rebuild) {
      avatars.forEach((a) => scene.remove(a.root));
      avatarDisposables.forEach((d) => d.dispose());
      avatarDisposables = [];
      avatars = teams.map((t) => makeAvatar(t.color, t.name, faceTex, avatarDisposables));
      avatars.forEach((a, i) => {
        a.home.copy(homeOf(i));
        a.root.position.copy(a.home);
        scene.add(a.root);
      });
    } else {
      avatars.forEach((a, i) => {
        if (runner?.team === i) return;
        a.home.copy(homeOf(i));
      });
    }
  }

  /* --- particles --- */
  const bits: Bit[] = [];
  const bitGeo = keep(new THREE.BoxGeometry(0.14, 0.14, 0.04));
  const dropGeo = keep(new THREE.IcosahedronGeometry(0.12, 0));
  const confettiMats = [0xff4d6d, 0xffcf3f, 0x4dd0ff, 0x7ed957, 0xb497ff, 0xffffff].map((c) =>
    keep(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })),
  );
  const waterMat = keep(new THREE.MeshStandardMaterial({ color: 0xe6f8ff, roughness: 0.2, transparent: true, opacity: 0.9 }));
  const dustMat = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.8 }));

  function spawnBits(n: number, at: THREE.Vector3, kind: "confetti" | "splash" | "dust") {
    if (opts.reducedMotion && kind !== "confetti") return;
    const count = opts.reducedMotion ? Math.min(n, 20) : n;
    for (let i = 0; i < count; i++) {
      const mat = kind === "confetti" ? confettiMats[i % confettiMats.length] : kind === "splash" ? waterMat : dustMat;
      const m = new THREE.Mesh(kind === "confetti" ? bitGeo : dropGeo, mat);
      m.position.copy(at);
      const a = Math.random() * Math.PI * 2;
      const v =
        kind === "confetti"
          ? new THREE.Vector3(Math.cos(a) * (2 + Math.random() * 4), 6 + Math.random() * 6, Math.sin(a) * 3)
          : kind === "splash"
            ? new THREE.Vector3(Math.cos(a) * 2.5 * Math.random(), 5 + Math.random() * 5, Math.sin(a) * 2 * Math.random())
            : new THREE.Vector3(Math.cos(a) * 1.6, 0.6 + Math.random(), Math.sin(a) * 0.8);
      scene.add(m);
      bits.push({
        m,
        v,
        spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
        life: 0,
        max: kind === "confetti" ? 2.4 : kind === "splash" ? 1.1 : 0.45,
        gravity: kind === "confetti" ? 9 : kind === "splash" ? 20 : 0,
        grow: kind === "dust" ? 2.2 : 0,
      });
    }
  }

  function updateBits(dt: number) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life += dt;
      b.v.y -= b.gravity * dt;
      if (b.gravity === 9) b.v.multiplyScalar(1 - dt * 1.4);
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += b.spin.x * dt;
      b.m.rotation.y += b.spin.y * dt;
      if (b.grow) b.m.scale.setScalar(1 + (b.life / b.max) * b.grow);
      if (b.life >= b.max) {
        scene.remove(b.m);
        bits.splice(i, 1);
      }
    }
  }

  /* --- runner --- */
  type Runner = { team: number; body: Body; input: Input; events: RunEvents; seg: number; respawn: number };
  let runner: Runner | null = null;

  /* --- camera --- */
  let mode: "attract" | "focus" | "follow" = "attract";
  let focusIndex = 0;
  const camTarget = new THREE.Vector3(4, 1, 0);
  const camLook = new THREE.Vector3(4, 1, 0);
  let attractX = 0;
  let aspect = 16 / 9;

  function desiredLook(): THREE.Vector3 {
    if (!course) return new THREE.Vector3(4, 1, 0);
    if (mode === "attract") {
      return new THREE.Vector3(attractX, 1.5, 0);
    }
    const a = avatars[mode === "follow" && runner ? runner.team : focusIndex];
    if (!a) return new THREE.Vector3(4, 1, 0);
    // Look a little ahead, so the next obstacles are on screen.
    return new THREE.Vector3(a.root.position.x + (mode === "follow" ? 3.2 : 4.2), Math.max(0.6, a.root.position.y + 1.0), 0);
  }

  function updateCamera(dt: number, snap = false) {
    const look = desiredLook();
    const k = snap ? 1 : 1 - Math.exp(-dt * (mode === "follow" ? 5 : 2.6));
    camLook.lerp(look, k);
    // Narrow screens need the camera further back to see the same gap.
    const back = aspect < 1.4 ? 15.5 : 12.5;
    camTarget.set(camLook.x - 1.4, camLook.y + 3.0, back);
    camera.position.lerp(camTarget, snap ? 1 : k);
    camera.lookAt(camLook);
    sun.position.set(camLook.x - 8, 18, 12);
    sun.target.position.set(camLook.x + 2, 0, 0);
    sea.position.x = camLook.x + 40;
    scenery.position.x = camLook.x * 0.55;
  }

  /* --- loop --- */
  let clock = 0;
  let acc = 0;
  let last = performance.now();
  let paused = false;
  let disposed = false;
  let raf = 0;
  let width = 0;
  let height = 0;
  const seaPos = seaGeo.attributes.position;

  function frame(now: number) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const real = Math.min(0.05, (now - last) / 1000);
    last = now;
    const dt = paused ? 0 : real;

    // Fixed-step physics so jumps are the same on every device.
    acc += dt;
    let steps = 0;
    while (acc >= DT && steps < 5) {
      acc -= DT;
      steps++;
      clock += DT;
      if (runner && course) stepRunner(runner, course);
    }
    if (steps === 5) acc = 0;

    // Platforms.
    for (const v of platViews) {
      if (v.plat.move) {
        const box = platAt(v.plat, clock);
        v.group.position.set(box.x0, box.top, 0);
      }
      if (v.spring) {
        v.springT += dt;
        const s = 1 + Math.exp(-v.springT * 6) * Math.sin(v.springT * 30) * 0.6;
        v.spring.scale.set(1, Math.max(0.3, s), 1);
      }
    }
    for (const f of flags) {
      const flag = f.pole.children[1] as THREE.Mesh | undefined;
      if (flag && flag.geometry instanceof THREE.PlaneGeometry && !opts.reducedMotion) {
        flag.rotation.y = Math.sin(clock * 2 + f.seg) * 0.25;
      } else {
        f.pole.rotation.y = clock * 0.8;
      }
    }

    // Avatars.
    avatars.forEach((a, i) => {
      if (runner && runner.team === i) {
        const b = runner.body;
        a.root.position.set(b.x, b.y, laneZ(i, teams.length));
        a.pose = b.grounded ? (Math.abs(b.vx) > 0.6 ? "run" : "idle") : "air";
        a.yaw = b.facing > 0 ? Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5;
        animate(a, dt, Math.abs(b.vx));
        return;
      }
      // Walk home after a pad change; otherwise idle facing the class.
      const d = a.home.x - a.root.position.x;
      const far = Math.abs(d) > 0.05 || Math.abs(a.home.y - a.root.position.y) > 0.05 || Math.abs(a.home.z - a.root.position.z) > 0.05;
      if (far && a.pose !== "cheer" && a.pose !== "sad") {
        const stepX = Math.sign(d) * Math.min(Math.abs(d), dt * 5);
        a.root.position.x += stepX;
        a.root.position.y += (a.home.y - a.root.position.y) * (1 - Math.exp(-dt * 8));
        a.root.position.z += (a.home.z - a.root.position.z) * (1 - Math.exp(-dt * 8));
        if (Math.abs(d) > 3) a.root.position.copy(a.home); // teleport long trips
        a.pose = "run";
        a.yaw = Math.abs(d) < 0.05 ? 0.25 : d > 0 ? Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5;
      } else if (a.pose === "run" || a.pose === "air") {
        a.pose = "idle";
      }
      if (a.pose === "idle") a.yaw = 0.25;
      if ((a.pose === "cheer" || a.pose === "sad") && a.poseT > 2.6) {
        a.pose = "idle";
        a.poseT = 0;
      }
      animate(a, dt, 4);
    });

    // Sea and clouds.
    if (!opts.reducedMotion && dt > 0) {
      for (let i = 0; i < seaPos.count; i++) {
        const x = seaBase[i * 3];
        const z = seaBase[i * 3 + 2];
        seaPos.setY(i, Math.sin(x * 0.35 + clock * 1.4) * 0.12 + Math.cos(z * 0.5 + clock * 1.1) * 0.1);
      }
      seaPos.needsUpdate = true;
      seaGeo.computeVertexNormals();
      clouds.forEach((c, i) => (c.position.x += dt * (0.15 + (i % 3) * 0.05)));
    }

    if (mode === "attract" && course) {
      attractX += dt * 2.2;
      if (attractX > course.length + 4) attractX = -4;
    }

    updateBits(dt);
    updateCamera(real);
    renderer.render(scene, camera);
  }

  function stepRunner(r: Runner, c: Course) {
    if (r.respawn > 0) {
      r.respawn -= DT;
      if (r.respawn <= 0) {
        const pad = c.pads[r.seg];
        const presses = r.input.presses;
        r.body = newBody(spawnX(c, r.seg), pad.top, presses);
        r.body.groundId = pad.id;
        spawnBits(14, new THREE.Vector3(r.body.x, r.body.y + 0.8, laneZ(r.team, teams.length)), "dust");
      }
      return;
    }
    const ev = step(r.body, r.input, c, clock, DT);
    const a = avatars[r.team];
    const at = new THREE.Vector3(r.body.x, r.body.y, laneZ(r.team, teams.length));
    if (ev.jumped) {
      r.events.onJump();
      if (a) a.squash = 0.35;
    }
    if (ev.landed) {
      r.events.onLand();
      spawnBits(6, at, "dust");
      if (a) {
        a.squash = 0.6;
        a.poseT = 0;
      }
    }
    if (ev.bounced) {
      r.events.onBounce();
      const v = platViews.find((p) => p.plat.kind === "bounce" && r.body.x >= p.plat.x0 - 0.5 && r.body.x <= p.plat.x1 + 0.5);
      if (v) v.springT = 0;
      if (a) a.squash = 0.8;
    }
    if (ev.fell) {
      r.events.onFall();
      spawnBits(26, new THREE.Vector3(r.body.x, WATER_Y, at.z), "splash");
      r.respawn = 0.9;
      r.body.y = -40; // hide below the water until respawn
      return;
    }
    if (reachedPad(r.body, c, r.seg + 1)) {
      r.events.onReach();
      spawnBits(70, new THREE.Vector3(r.body.x, r.body.y + 1.5, at.z), "confetti");
      runnerReached = true;
      const team = r.team;
      runner = null;
      if (a) {
        a.home.set(r.body.x, r.body.y, laneZ(team, teams.length));
        a.pose = "cheer";
        a.poseT = 0;
      }
      mode = "focus";
      focusIndex = team;
    }
  }

  let runnerReached = false;

  raf = requestAnimationFrame(frame);

  return {
    canvas,
    setSize(w, h) {
      if (!w || !h) return;
      width = w;
      height = h;
      aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.fov = aspect < 1.4 ? 46 : 40;
      camera.updateProjectionMatrix();
    },
    setCourse(c) {
      course = c;
      runner = null;
      buildCourseMeshes(c);
      avatars.forEach((a, i) => {
        a.home.copy(homeOf(i));
        a.root.position.copy(a.home);
      });
      attractX = -2;
      updateCamera(0, true);
    },
    setTeams,
    focusTeam(i) {
      mode = "focus";
      focusIndex = i;
      setActive(i);
    },
    attract() {
      mode = "attract";
      runner = null;
      setActive(-1);
    },
    startRun(i, input, events) {
      if (!course || !teams[i]) return;
      const seg = teams[i].seg;
      if (seg >= course.segments) return;
      const pad = course.pads[seg];
      const a = avatars[i];
      const body = newBody(a ? a.root.position.x : spawnX(course, seg), pad.top, input.presses);
      body.groundId = pad.id;
      runnerReached = false;
      runner = { team: i, body, input, events, seg, respawn: 0 };
      mode = "follow";
    },
    stopRun() {
      const r = runner;
      const reached = runnerReached;
      runnerReached = false;
      if (r) {
        runner = null;
        mode = "focus";
        focusIndex = r.team;
        const a = avatars[r.team];
        if (a && course) {
          // Back to the checkpoint in a puff.
          spawnBits(16, a.root.position.clone().add(new THREE.Vector3(0, 0.8, 0)), "dust");
          a.home.copy(homeOf(r.team));
          a.root.position.copy(a.home);
          spawnBits(16, a.home.clone().add(new THREE.Vector3(0, 0.8, 0)), "dust");
        }
      }
      return reached;
    },
    cheer(i) {
      const a = avatars[i];
      if (!a) return;
      a.pose = "cheer";
      a.poseT = 0;
      spawnBits(50, a.root.position.clone().add(new THREE.Vector3(0, 2, 0)), "confetti");
    },
    sad(i) {
      const a = avatars[i];
      if (!a) return;
      a.pose = "sad";
      a.poseT = 0;
    },
    setPaused(p) {
      paused = p;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      clearCourse();
      avatarDisposables.forEach((d) => d.dispose());
      bits.forEach((b) => scene.remove(b.m));
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      void width;
      void height;
    },
  };
}
