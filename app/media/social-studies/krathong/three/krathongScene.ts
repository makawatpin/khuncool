// controller ของฉากประดิษฐ์กระทง 3D — ไม่ใช่ React component
// KrathongStudio สร้างครั้งเดียวต่อการเปิดหน้า แล้วฟังเหตุการณ์ผ่าน events
//
// ขั้นที่ทำได้ในต้นแบบนี้: พับมุมใบตองสองมุม → พลิกกลีบ → แตะขอบหยวกเพื่อกลัด ครบ 8 กลีบ
// ทุกอย่างวาดด้วยโค้ด: ใบตอง หยวก น้ำ ฟ้า พระจันทร์ — ไม่มีไฟล์โมเดลหรือรูปภาพ
//
// ใช้ WebGL (ไม่ใช่ WebGPU) เพื่อให้เปิดได้บนคอมโรงเรียนและแท็บเล็ตทั่วไป
// ถ้าเครื่องช้า ระบบจะปิด bloom และลดความละเอียดเงาเองหลังวัดเฟรมเรตช่วงแรก

import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  STRIP_H,
  STRIP_W,
  petalPoint,
  ringSlots,
  snapTo,
  ringError,
  angleGap,
  wrapAngle,
  type Corner,
} from "../petalFold";
import {
  glowTexture,
  hintTexture,
  leafTextures,
  lotusPetalTextures,
  lotusPadTexture,
  breadTextures,
  breadTopTexture,
  breadSideTexture,
  moonTexture,
  trunkSideTexture,
  trunkTopTexture,
  waterNormalTexture,
} from "./textures";
import { createOfferingKit, flameTexture, smokeTexture, type FlowerKind } from "./offerings";

import { STYLES, type PetalRow, type StyleDef, type StyleId } from "./styles";

export type { FlowerKind, StyleId };

export type Phase =
  | "choose" // 01 เลือกแบบ
  | "foldFirst" | "foldSecond" | "flip" | "place" | "pinning" | "done" // 02 ใบตอง
  | "flowers" | "flowersDone" // 03 ดอกไม้
  | "candle" | "incense" | "light" | "lighting" // 04 ธูปเทียน
  | "wish" | "wishing" // 05 อธิษฐาน
  | "float" | "floating" | "floated"; // 06 ลอยกระทง
export type SceneStats = { style: StyleId; petalTotal: number; petals: number; symmetry: number; flowers: number; kinds: number; candle: boolean; incense: number };
export type SceneEvents = {
  onPhase: (phase: Phase) => void;
  onStats: (stats: SceneStats) => void;
  onFold: (progress: number) => void;
  onFailure: () => void;
};
export type KrathongScene = {
  reset(): void;
  setSound(on: boolean): void;
  /** Space/Enter: พับมุมปัจจุบันให้เอง หรือกลัดกลีบที่ตำแหน่งที่เล็งอยู่ */
  primaryAction(): void;
  /** ลูกศรซ้าย/ขวา: เลื่อนตำแหน่งที่จะกลัดไปหนึ่งช่อง */
  nudge(dir: -1 | 1): void;
  /** ไปขั้นถัดไปหลังขั้นปัจจุบันเสร็จ (done → flowers, flowersDone → candle) */
  nextStep(): void;
  setFlower(kind: FlowerKind): void;
  /** เลือกแบบกระทง (ได้เฉพาะตอนยังไม่เริ่มทำ) */
  setStyle(id: StyleId): void;
  startBuild(): void;
  /** หมุนกล้องรอบกระทง (เรเดียน) */
  orbit(dYaw: number, dPitch?: number): void;
  zoom(factor: number): void;
  resetView(): void;
  makeWish(): void;
  dispose(): void;
};

export const FLOWER_GOAL = 8;
export const INCENSE_COUNT = 3;

// ── ค่าคงที่ของฉาก ───────────────────────────────────────────────────────────

const BASE_R = 1.0;
const BASE_H = 0.42;
const BASE_Y = 0.1; // จมน้ำราวหนึ่งในสี่
const BASE_TOP = BASE_Y + BASE_H / 2;
const PETAL_R = BASE_R + 0.05;
const PETAL_Y = BASE_TOP - 0.27;
const FRONT_ANGLE = Math.PI / 2; // +z คือฝั่งที่หันหากล้อง
const MOON_POS = new THREE.Vector3(-9, 10.5, -38);
const FOLD_ORDER: Corner[] = ["right", "left"]; // ใบหันหลังให้กล้อง: มุมขวาของใบอยู่ซ้ายจอ
const COMMIT_AT = 0.55;

// ── tween เล็ก ๆ ────────────────────────────────────────────────────────────

type Tween = { t0: number; dur: number; ease: (x: number) => number; step: (k: number) => void; done?: () => void };
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x: number) => {
  const c1 = 1.5;
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

// ── เสียง: สังเคราะห์สด ไม่มีไฟล์ ────────────────────────────────────────────

function createSound() {
  let ctx: AudioContext | null = null;
  let on = true;
  const ensure = () => {
    if (!on) return null;
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  };
  const noise = (c: AudioContext, secs: number) => {
    const buf = c.createBuffer(1, Math.ceil(c.sampleRate * secs), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    return src;
  };
  return {
    setOn(v: boolean) {
      on = v;
    },
    unlock() {
      ensure();
    },
    /** ใบตองเสียดสีกัน: noise ผ่าน bandpass ค่อย ๆ ดังแล้วจาง */
    rustle(amount = 1) {
      const c = ensure();
      if (!c) return;
      const src = noise(c, 0.35);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2600 + Math.random() * 1200;
      bp.Q.value = 0.8;
      const g = c.createGain();
      const t = c.currentTime;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.07 * amount, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      src.connect(bp).connect(g).connect(c.destination);
      src.start(t);
    },
    /** เข็มหมุดทะลุหยวก: คลิกสั้น + เสียงทุ้มของเนื้อหยวก */
    pin() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const src = noise(c, 0.05);
      const hp = c.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 3500;
      const g = c.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      src.connect(hp).connect(g).connect(c.destination);
      src.start(t);
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(190, t);
      o.frequency.exponentialRampToValueAtTime(90, t + 0.12);
      const og = c.createGain();
      og.gain.setValueAtTime(0.12, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(og).connect(c.destination);
      o.start(t);
      o.stop(t + 0.16);
    },
    /** ครบทุกกลีบ: คอร์ดระฆังเบา ๆ */
    chime() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = c.createOscillator();
        o.type = "sine";
        o.frequency.value = f;
        const g = c.createGain();
        const s = t + i * 0.09;
        g.gain.setValueAtTime(0, s);
        g.gain.linearRampToValueAtTime(0.07, s + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6);
        o.connect(g).connect(c.destination);
        o.start(s);
        o.stop(s + 1.7);
      });
    },
    /** ดอกไม้ตกลงบนหยวก: เสียงทุ้มนุ่ม */
    soft() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(320 + Math.random() * 80, t);
      o.frequency.exponentialRampToValueAtTime(140, t + 0.12);
      const g = c.createGain();
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.18);
      const src = noise(c, 0.08);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.04, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      src.connect(bp).connect(ng).connect(c.destination);
      src.start(t);
    },
    /** ขีดไม้ขีด: เสียงครูดแล้วฟู่ */
    strike() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const src = noise(c, 0.7);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(4200, t);
      bp.frequency.exponentialRampToValueAtTime(900, t + 0.6);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      src.connect(bp).connect(g).connect(c.destination);
      src.start(t);
    },
    /** กระทงแตะน้ำ: น้ำกระเพื่อมทุ้ม ๆ */
    splash() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const src = noise(c, 1.2);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1400, t);
      lp.frequency.exponentialRampToValueAtTime(260, t + 1.1);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      src.connect(lp).connect(g).connect(c.destination);
      src.start(t);
    },
    dispose() {
      void ctx?.close();
      ctx = null;
    },
  };
}

// ── ตัวฉาก ──────────────────────────────────────────────────────────────────

export function createKrathongScene(
  container: HTMLElement,
  opts: { reducedMotion: boolean; events: SceneEvents },
): KrathongScene | null {
  const { events, reducedMotion } = opts;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  } catch {
    events.onFailure();
    return null;
  }

  let high = !(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 2 : 1.25));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none";
  container.appendChild(canvas);

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0d1838, 0.028);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  scene.environment = keep(pmrem.fromScene(roomEnv, 0.04).texture);
  roomEnv.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.22;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 400);
  let camDistScale = 1;
  // มุมกล้องแต่ละขั้น: offset จากจุดที่มอง (คูณ camDistScale บนจอแนวตั้ง) + จุดที่มอง
  const SHOTS = {
    build: { off: new THREE.Vector3(0, 1.9, 5.1), at: new THREE.Vector3(0, 0.55, 0) },
    // ตอนเลือกแบบ: เลื่อนกระทงไปทางขวาของจอ ไม่ให้แผงเลือกแบบบัง (เฉพาะจอแนวนอน)
    choose: { off: new THREE.Vector3(0, 1.9, 5.1), at: new THREE.Vector3(-1.0, 0.55, 0) },
    top: { off: new THREE.Vector3(0, 3.5, 3.2), at: new THREE.Vector3(0, 0.25, 0.1) },
    close: { off: new THREE.Vector3(0, 2.2, 3.0), at: new THREE.Vector3(0, 0.4, -0.15) },
    float: { off: new THREE.Vector3(0, 1.7, 6.4), at: new THREE.Vector3(0, 0.4, 0) },
  };
  const shotOff = SHOTS.build.off.clone();
  const shotAt = SHOTS.build.at.clone();
  /** จุดที่มองติดตามกระทงตอนลอย */
  let followKrathong = false;
  // มุมกล้องที่ผู้ใช้หมุนเอง ซ้อนบนมุมของแต่ละขั้น
  let userYaw = 0;
  let userPitch = 0;
  let userZoom = 1;
  const sph = new THREE.Spherical();
  const camOff = new THREE.Vector3();

  // ฟ้า: ไล่สีจากขอบฟ้าครามอมม่วงขึ้นไปน้ำเงินเข้ม และมีรัศมีนวลรอบพระจันทร์
  const moonDir = MOON_POS.clone().normalize();
  const sky = new THREE.Mesh(
    keep(new THREE.SphereGeometry(200, 48, 24)),
    keep(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uMoon: { value: moonDir } },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uMoon;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, -0.2, 1.0);
            vec3 horizon = vec3(0.13, 0.17, 0.36);
            vec3 mid = vec3(0.04, 0.07, 0.19);
            vec3 top = vec3(0.012, 0.02, 0.07);
            vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
            col = mix(col, top, smoothstep(0.2, 0.85, h));
            float m = max(dot(vDir, uMoon), 0.0);
            col += vec3(0.95, 0.85, 0.62) * pow(m, 60.0) * 0.55;
            col += vec3(0.35, 0.38, 0.6) * pow(m, 6.0) * 0.18;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    ),
  );
  scene.add(sky);

  // ดาว
  {
    const n = 900;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2;
      const v = 0.08 + Math.random() * 0.92;
      const y = Math.pow(v, 0.7);
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(u) * r * 150, y * 150, Math.sin(u) * r * 150], i * 3);
      const w = 0.55 + Math.random() * 0.45;
      col.set([w, w * (0.92 + Math.random() * 0.08), w + Math.random() * 0.1], i * 3);
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(
      g,
      keep(new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.85, fog: false, depthWrite: false })),
    );
    scene.add(stars);
  }

  // พระจันทร์เต็มดวง
  const warmGlow = keep(glowTexture("rgba(255,236,190,1)", "rgba(255,200,120,0.35)"));
  const coolGlow = keep(glowTexture("rgba(230,236,255,0.9)", "rgba(150,170,255,0.18)"));
  {
    const disc = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: keep(moonTexture()), fog: false, depthWrite: false })));
    disc.scale.setScalar(3.4);
    disc.position.copy(MOON_POS);
    const halo1 = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: coolGlow, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 })));
    halo1.scale.setScalar(16);
    halo1.position.copy(MOON_POS);
    const halo2 = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: warmGlow, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.1 })));
    halo2.scale.setScalar(28);
    halo2.position.copy(MOON_POS);
    scene.add(halo2, halo1, disc);
  }

  // ทิวเขาริมฝั่งไกล ๆ และไฟหมู่บ้าน
  {
    const shape = new THREE.Shape();
    shape.moveTo(-140, -2);
    for (let x = -140; x <= 140; x += 2) {
      const y = 2.2 + Math.sin(x * 0.045) * 1.6 + Math.sin(x * 0.13 + 1.3) * 0.7 + Math.sin(x * 0.31) * 0.25;
      shape.lineTo(x, y);
    }
    shape.lineTo(140, -2);
    const hills = new THREE.Mesh(keep(new THREE.ShapeGeometry(shape)), keep(new THREE.MeshBasicMaterial({ color: 0x070b1c, fog: false })));
    hills.position.z = -70;
    scene.add(hills);
    const villMat = keep(new THREE.SpriteMaterial({ map: warmGlow, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }));
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(villMat);
      s.scale.setScalar(0.35 + Math.random() * 0.5);
      s.position.set(-60 + Math.random() * 120, 0.3 + Math.random() * 1.1, -68);
      scene.add(s);
    }
  }

  // แม่น้ำ: Water ของ three.js สะท้อนฉากจริง (พระจันทร์ กระทงไกล ๆ และกระทงของเรา)
  const water = new Water(keep(new THREE.PlaneGeometry(400, 400)), {
    textureWidth: high ? 1024 : 512,
    textureHeight: high ? 1024 : 512,
    waterNormals: keep(waterNormalTexture()),
    sunDirection: moonDir.clone(),
    sunColor: 0x9a8c6a,
    waterColor: 0x020a1a,
    distortionScale: 0.9,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.material.uniforms.size.value = 9;
  keep(water.material);
  scene.add(water);

  // แสง
  const hemi = new THREE.HemisphereLight(0x5068b0, 0x050812, 0.55);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight(0xc8d6ff, 2.1);
  moonLight.position.copy(moonDir).multiplyScalar(12);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
  const sc = moonLight.shadow.camera;
  sc.left = sc.bottom = -2.6;
  sc.right = sc.top = 2.6;
  sc.near = 2;
  sc.far = 26;
  moonLight.shadow.bias = -0.0004;
  moonLight.shadow.normalBias = 0.02;
  scene.add(moonLight, moonLight.target);
  // ไฟอุ่นจากโคมริมน้ำด้านขวา: ให้ขอบใบตองมีประกายส้ม ตัดกับแสงจันทร์สีฟ้า
  const warm = new THREE.PointLight(0xffa860, 7, 9, 1.6);
  warm.position.set(2.8, 1.4, 2.2);
  scene.add(warm);
  const rim = new THREE.DirectionalLight(0x8fa8ff, 0.9);
  rim.position.set(-3, 2, -4);
  scene.add(rim);

  // กระทงไกล ๆ ที่ลอยอยู่แล้ว: แสงเทียนวูบไหวและสะท้อนน้ำ
  type Far = { s: THREE.Sprite; core: THREE.Sprite; speed: number; phase: number };
  const far: Far[] = [];
  {
    const mat = keep(new THREE.SpriteMaterial({ map: warmGlow, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }));
    const coreMat = keep(new THREE.SpriteMaterial({ map: warmGlow, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    for (let i = 0; i < 11; i++) {
      const s = new THREE.Sprite(mat);
      const core = new THREE.Sprite(coreMat);
      const z = -6 - Math.random() * 26;
      s.position.set(-20 + Math.random() * 40, 0.18, z);
      core.position.copy(s.position);
      s.scale.setScalar(1.1 + Math.random() * 0.6);
      core.scale.setScalar(0.22);
      scene.add(s, core);
      far.push({ s, core, speed: 0.08 + Math.random() * 0.12, phase: Math.random() * 10 });
    }
  }

  // หิ่งห้อย
  const fireflyCount = 46;
  const ffPos = new Float32Array(fireflyCount * 3);
  const ffSeed = Array.from({ length: fireflyCount }, () => ({
    x: (Math.random() - 0.5) * 14,
    y: 0.4 + Math.random() * 2.2,
    z: -1 - Math.random() * 9,
    p: Math.random() * 10,
  }));
  const ffGeo = keep(new THREE.BufferGeometry());
  ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
  const fireflies = new THREE.Points(
    ffGeo,
    keep(new THREE.PointsMaterial({ map: warmGlow, size: 0.13, color: 0xfff0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })),
  );
  scene.add(fireflies);

  // ── กระทง: ฐาน (หยวกกล้วยหรือขนมปัง ตามแบบที่เลือก) ─────────────────────────

  const krathong = new THREE.Group();
  scene.add(krathong);

  const sideTex = keep(trunkSideTexture(aniso));
  sideTex.repeat.set(3, 1);
  const breadSideTex = keep(breadSideTexture(aniso));
  breadSideTex.repeat.set(3, 1);
  const baseMats: Record<StyleDef["base"], THREE.Material[]> = {
    trunk: [
      keep(new THREE.MeshPhysicalMaterial({ map: sideTex, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color(0xe8ffd0), sheenRoughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.5 })),
      keep(new THREE.MeshPhysicalMaterial({ map: keep(trunkTopTexture(aniso)), color: 0xc9cbb8, roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.45, sheen: 0.05, sheenColor: new THREE.Color(0xffffe8) })),
      keep(new THREE.MeshStandardMaterial({ color: 0x9fb36a, roughness: 0.8 })),
    ],
    bread: [
      keep(new THREE.MeshPhysicalMaterial({ map: breadSideTex, roughness: 0.8, sheen: 0.45, sheenColor: new THREE.Color(0xffd9a0) })),
      keep(new THREE.MeshPhysicalMaterial({ map: keep(breadTopTexture(aniso)), roughness: 0.88, sheen: 0.35, sheenColor: new THREE.Color(0xfff0c8) })),
      keep(new THREE.MeshStandardMaterial({ color: 0x9a5a22, roughness: 0.9 })),
    ],
  };
  const base = new THREE.Mesh(keep(new THREE.CylinderGeometry(BASE_R, BASE_R * 1.04, BASE_H, 128, 1, false)), baseMats.trunk);
  base.position.y = BASE_Y;
  base.castShadow = true;
  base.receiveShadow = true;
  krathong.add(base);

  // ใบบัวรองใต้กระทง (แบบดอกบัว): ขอบงอนขึ้นเล็กน้อยแบบใบบัวจริง
  const padGeo = keep(new THREE.CircleGeometry(1.75, 96, 0.12, Math.PI * 2 - 0.24));
  {
    const pos = padGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getY(i)) / 1.75;
      pos.setZ(i, 0.09 * r * r * r);
    }
    padGeo.computeVertexNormals();
  }
  const pad = new THREE.Mesh(
    padGeo,
    keep(new THREE.MeshPhysicalMaterial({ map: keep(lotusPadTexture(aniso)), roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.45, side: THREE.DoubleSide })),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.02;
  pad.receiveShadow = true;
  pad.visible = false;
  krathong.add(pad);

  // พื้นที่แตะสำหรับกลัด (มองไม่เห็น): ทรงกระบอกใหญ่กว่าฐานเล็กน้อย + หน้าตัดด้านบน
  const hitMat = keep(new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
  const rimHit = new THREE.Mesh(keep(new THREE.CylinderGeometry(BASE_R + 0.32, BASE_R + 0.32, 1.6, 48, 1, true)), hitMat);
  rimHit.position.y = BASE_TOP + 0.2;
  const topHit = new THREE.Mesh(keep(new THREE.CircleGeometry(BASE_R + 0.32, 48)), hitMat);
  topHit.rotation.x = -Math.PI / 2;
  topHit.position.y = BASE_TOP;
  krathong.add(rimHit, topHit);

  // จุดเรืองแสงบอกตำแหน่งที่ควรกลัด (โผล่หลังกลีบแรก)
  const slotMat = keep(new THREE.SpriteMaterial({ map: coolGlow, color: 0xfff3c0, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.0 }));
  const slotDots = Array.from({ length: 16 }, () => {
    const s = new THREE.Sprite(slotMat);
    s.scale.setScalar(0.16);
    s.visible = false;
    krathong.add(s);
    return s;
  });

  // ── วัสดุกลีบแต่ละแบบ ────────────────────────────────────────────────────────

  type PetalMats = { front: THREE.MeshPhysicalMaterial; back: THREE.MeshPhysicalMaterial };
  const leaf = leafTextures(aniso);
  const lotusTex = lotusPetalTextures(aniso);
  const breadTex = breadTextures(aniso);
  for (const t of [leaf, lotusTex, breadTex]) {
    keep(t.front);
    keep(t.back);
    keep(t.bump);
  }
  const petalMats: Record<StyleDef["petal"], PetalMats> = {
    banana: {
      front: keep(
        new THREE.MeshPhysicalMaterial({
          map: leaf.front,
          bumpMap: leaf.bump,
          bumpScale: 0.8,
          roughness: 0.34,
          clearcoat: 0.85,
          clearcoatRoughness: 0.22,
          sheen: 0.35,
          sheenColor: new THREE.Color(0xc8f59a),
          // แสงทะลุใบแบบประหยัด: เรืองจากสีใบเองเล็กน้อย ทำให้ใบไม่ทึบเหมือนพลาสติก
          emissive: 0xffffff,
          emissiveMap: leaf.front,
          emissiveIntensity: 0.07,
          side: THREE.FrontSide,
        }),
      ),
      back: keep(
        new THREE.MeshPhysicalMaterial({
          map: leaf.back,
          bumpMap: leaf.bump,
          bumpScale: 0.5,
          roughness: 0.68,
          sheen: 0.5,
          sheenColor: new THREE.Color(0xeaffd0),
          emissive: 0xffffff,
          emissiveMap: leaf.back,
          emissiveIntensity: 0.05,
          side: THREE.BackSide,
        }),
      ),
    },
    lotus: {
      front: keep(
        new THREE.MeshPhysicalMaterial({
          map: lotusTex.front,
          bumpMap: lotusTex.bump,
          bumpScale: 0.3,
          roughness: 0.46,
          clearcoat: 0.18,
          sheen: 0.8,
          sheenColor: new THREE.Color(0xffd6e6),
          emissive: 0xffffff,
          emissiveMap: lotusTex.front,
          emissiveIntensity: 0.1,
          side: THREE.FrontSide,
        }),
      ),
      back: keep(
        new THREE.MeshPhysicalMaterial({ map: lotusTex.back, roughness: 0.58, sheen: 0.6, sheenColor: new THREE.Color(0xffe6ee), emissive: 0xffffff, emissiveMap: lotusTex.back, emissiveIntensity: 0.08, side: THREE.BackSide }),
      ),
    },
    bread: {
      front: keep(new THREE.MeshPhysicalMaterial({ map: breadTex.front, bumpMap: breadTex.bump, bumpScale: 1.4, roughness: 0.86, sheen: 0.35, sheenColor: new THREE.Color(0xffe0b0), side: THREE.FrontSide })),
      back: keep(new THREE.MeshPhysicalMaterial({ map: breadTex.back, bumpMap: breadTex.bump, bumpScale: 1.2, roughness: 0.9, sheen: 0.3, sheenColor: new THREE.Color(0xfff0c8), side: THREE.BackSide })),
    },
  };
  let frontMat = petalMats.banana.front;
  let backMat = petalMats.banana.back;

  const SEG_X = 30;
  const SEG_Y = 52;
  function makeLeafGeometry() {
    const g = new THREE.PlaneGeometry(STRIP_W, STRIP_H, SEG_X, SEG_Y);
    g.translate(0, STRIP_H / 2, 0);
    g.userData.rest = Float32Array.from(g.attributes.position.array as Float32Array);
    return g;
  }
  function shapeLeaf(g: THREE.BufferGeometry, tl: number, tr: number, cup: number) {
    const rest = g.userData.rest as Float32Array;
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const p = petalPoint(rest[i * 3], rest[i * 3 + 1], tl, tr, cup);
      pos.setXYZ(i, p[0], p[1], p[2]);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }

  function makePetalMesh(g: THREE.BufferGeometry) {
    const pivot = new THREE.Group();
    const f = new THREE.Mesh(g, frontMat);
    const b = new THREE.Mesh(g, backMat);
    f.castShadow = b.castShadow = true;
    f.receiveShadow = b.receiveShadow = true;
    pivot.add(f, b);
    return pivot;
  }

  // กลีบที่กลัดแล้วทุกกลีบใช้รูปทรงเดียวกัน (พับครบเหมือนกัน) จึงแชร์ geometry ชุดเดียว
  const petalGeo = keep(makeLeafGeometry());
  shapeLeaf(petalGeo, 1, 1, 1);

  const pinShaftGeo = keep(new THREE.CylinderGeometry(0.0035, 0.0035, 0.16, 8));
  pinShaftGeo.rotateZ(Math.PI / 2);
  pinShaftGeo.translate(-0.08, 0, 0);
  const pinHeadGeo = keep(new THREE.SphereGeometry(0.02, 20, 14));
  const pinShaftMat = keep(new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: 1, roughness: 0.22 }));
  const pinHeadMat = keep(new THREE.MeshPhysicalMaterial({ color: 0xfff4ec, roughness: 0.18, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(0xffd6e8), iridescence: 0.6 }));

  // ── สถานะ ─────────────────────────────────────────────────────────────────

  const sound = createSound();
  let style: StyleDef = STYLES.classic;
  let phase: Phase = "choose";
  let foldT: [number, number] = [0, 0]; // ตามลำดับ FOLD_ORDER
  /** มุมของกลีบที่กลัดแล้ว แยกตามชั้น */
  let placedRows: number[][] = [[]];
  let row = 0;
  const placedObjs: THREE.Object3D[] = [];
  const previewObjs: THREE.Object3D[] = [];
  let hoverAngle = FRONT_ANGLE;
  let shownAngle = FRONT_ANGLE;
  let tweens: Tween[] = [];
  let doneAt = -1;
  let clockMs = 0;
  let shakeY = 0;

  const TAU = Math.PI * 2;
  const curRow = () => style.rows[row];
  const rowPlaced = () => placedRows[row];
  const totalPlaced = () => placedRows.reduce((a, r) => a + r.length, 0);
  const petalTotal = () => style.rows.reduce((a, r) => a + r.count, 0);
  /** ช่องของชั้น ri — ทุกชั้นนับจากกลีบแรกของชั้นล่าง (ยังไม่มีกลีบแรก = ยังไม่มีช่อง) */
  function rowSlots(ri = row) {
    const anchor = placedRows[0][0];
    if (anchor === undefined) return [];
    const r = style.rows[ri];
    return ringSlots(anchor, r.count, r.offset);
  }
  const snap = (a: number) => snapTo(a, rowSlots(), rowPlaced());
  /** ความสมมาตรรวมทุกชั้น 0–100 (กลีบแรกเป็นหลัก ไม่นับ) */
  function symmetry() {
    let err = 0;
    let worst = 0;
    style.rows.forEach((r, ri) => {
      const slots = rowSlots(ri);
      const ps = ri === 0 ? placedRows[0].slice(1) : placedRows[ri];
      if (slots.length === 0 || ps.length === 0) return;
      err += ringError(ps, slots);
      worst += (ps.length * Math.PI) / r.count;
    });
    return worst === 0 ? 100 : Math.round(100 * (1 - err / worst));
  }

  // ใบที่กำลังพับ: holder หันเข้ากล้อง · pivot หมุนพลิก · ใน pivot คือตัวใบ
  let workGeo = makeLeafGeometry();
  let work = makePetalMesh(workGeo);
  const holder = new THREE.Group();
  holder.add(work);
  holder.visible = false;
  scene.add(holder);
  const hint = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: keep(hintTexture()), depthWrite: false, depthTest: false })));
  hint.scale.setScalar(0.26);
  hint.renderOrder = 10;
  work.add(hint);

  const dur = (ms: number) => (reducedMotion ? ms * 0.5 : ms);
  const tween = (ms: number, step: (k: number) => void, done?: () => void, ease = easeInOut) => {
    tweens.push({ t0: clockMs, dur: dur(ms), ease, step, done });
  };
  const setPhase = (p: Phase) => {
    phase = p;
    events.onPhase(p);
    const tappable: Phase[] = ["place", "flowers", "flowersDone", "candle", "incense", "light", "float"];
    canvas.style.cursor = p === "foldFirst" || p === "foldSecond" ? "grab" : tappable.includes(p) ? "pointer" : "move";
  };
  const emitStats = () =>
    events.onStats({
      style: style.id,
      petals: totalPlaced(),
      petalTotal: petalTotal(),
      symmetry: symmetry(),
      flowers: flowers.length,
      kinds: new Set(flowers.map((f) => f.kind)).size,
      candle: candleObj !== null,
      incense: incenseObjs.length,
    });

  function placeHolder() {
    // ใบที่กำลังพับลอยอยู่หน้ากล้องเสมอ (แม้ผู้ใช้หมุนมุมกล้อง) ค่อนลงล่างเล็กน้อย
    const camDir = tmpHolder.subVectors(camera.position, shotAt).normalize();
    holder.position.copy(shotAt).addScaledVector(camDir, 2.25 * camDistScale * userZoom);
    holder.position.y -= 0.12;
    holder.lookAt(camera.position);
    holder.scale.setScalar(camDistScale * userZoom);
  }
  const tmpHolder = new THREE.Vector3();

  function resetWork() {
    work.rotation.set(0, Math.PI, 0); // หันด้านหลังใบเข้าหากล้อง พับแล้วพลิกโชว์ด้านหน้า
    work.position.set(0, 0, 0);
    work.scale.setScalar(1);
    foldT = [0, 0];
    shapeLeaf(workGeo, 0, 0, 0);
    hint.visible = true;
    updateHint();
  }

  function updateHint() {
    const i = phase === "foldSecond" ? 1 : 0;
    const corner = FOLD_ORDER[i];
    const cx = corner === "left" ? -STRIP_W / 2 : STRIP_W / 2;
    const tl = corner === "left" ? foldT[i] : FOLD_ORDER[0] === "left" ? foldT[0] : 0;
    const tr = corner === "right" ? foldT[i] : FOLD_ORDER[0] === "right" ? foldT[0] : 0;
    const p = petalPoint(cx, STRIP_H, tl, tr, 0);
    // ขยับเข้ามาในเนื้อใบเล็กน้อย ให้จุดอยู่บนใบ ไม่ลอยออกนอกมุม
    hint.position.set(p[0] - Math.sign(cx) * 0.06, p[1] - 0.06, p[2] - 0.02);
  }

  function applyFold() {
    const t = { left: 0, right: 0 } as Record<Corner, number>;
    t[FOLD_ORDER[0]] = foldT[0];
    t[FOLD_ORDER[1]] = foldT[1];
    shapeLeaf(workGeo, t.left, t.right, 0);
    updateHint();
  }

  function petalPose(angle: number, lift: number, r: PetalRow = curRow()) {
    const rad = PETAL_R + r.dr + lift * 0.3;
    const pos = new THREE.Vector3(Math.cos(angle) * rad, PETAL_Y + r.dy + lift * 0.42, Math.sin(angle) * rad);
    const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(r.tilt - lift * 0.12, Math.PI / 2 - angle, 0, "YXZ"));
    return { pos, quat, scale: r.scale };
  }

  function finishFold(i: 0 | 1) {
    const from = foldT[i];
    sound.rustle(0.8);
    tween(
      260 * (1 - from) + 80,
      (k) => {
        foldT[i] = from + (1 - from) * k;
        applyFold();
        events.onFold(foldT[i]);
      },
      () => {
        if (i === 0) {
          setPhase("foldSecond");
          updateHint();
        } else flip();
      },
      easeOut,
    );
  }

  function flip() {
    setPhase("flip");
    hint.visible = false;
    sound.rustle(1.2);
    const t = { left: 1, right: 1 };
    tween(
      950,
      (k) => {
        work.rotation.y = Math.PI * (1 - k);
        work.position.y = Math.sin(k * Math.PI) * 0.12;
        work.rotation.z = Math.sin(k * Math.PI) * 0.18;
        shapeLeaf(workGeo, t.left, t.right, k);
      },
      () => flyToRim(),
    );
  }

  function flyToRim() {
    // ย้ายใบไปอยู่ในกลุ่มกระทง (คงตำแหน่งบนจอเดิม) แล้วเลื่อนไปลอยรอเหนือขอบฐาน
    krathong.attach(work);
    hoverAngle = totalPlaced() === 0 ? frontAngle() : nextSuggested();
    shownAngle = hoverAngle;
    const p0 = work.position.clone();
    const q0 = work.quaternion.clone();
    const s0 = work.scale.x;
    const target = petalPose(hoverAngle, 1);
    tween(
      750,
      (k) => {
        work.position.lerpVectors(p0, target.pos, k);
        work.position.y += Math.sin(k * Math.PI) * 0.35;
        work.quaternion.slerpQuaternions(q0, target.quat, k);
        work.scale.setScalar(s0 + (target.scale - s0) * k);
      },
      () => {
        setPhase("place");
        showSlots();
      },
    );
  }

  /** มุมบนกระทงที่หันหากล้องอยู่ตอนนี้ (กระทงอาจถูกหมุน หรือผู้ใช้หมุนกล้อง) */
  function frontAngle() {
    krathong.updateMatrixWorld();
    const local = krathong.worldToLocal(camera.position.clone());
    return Math.atan2(local.z, local.x);
  }

  function nextSuggested() {
    const slots = rowSlots();
    const taken = rowPlaced();
    const free = slots.filter((s) => !taken.some((p) => angleGap(p, s) < 0.1));
    if (free.length === 0) return wrapAngle(hoverAngle);
    // ช่องว่างที่ใกล้ด้านหน้ากล้องที่สุด: เด็กเห็นชัด ไม่ต้องกลัดด้านหลังก่อน
    const front = frontAngle();
    return free.reduce((best, s) => (angleGap(s, front) < angleGap(best, front) ? s : best));
  }

  function showSlots() {
    const slots = rowSlots();
    const taken = rowPlaced();
    const rad = BASE_R + 0.02 + Math.min(0, curRow().dr);
    slotDots.forEach((d, i) => {
      const s = slots[i];
      const free = s !== undefined && !taken.some((p) => angleGap(p, s) < 0.1);
      d.visible = free;
      if (free) d.position.set(Math.cos(s) * rad, BASE_TOP + 0.015, Math.sin(s) * rad);
    });
  }

  function commitPlacement() {
    if (phase !== "place") return;
    setPhase("pinning");
    const angle = snap(shownAngle);
    const target = petalPose(angle, 0);
    const p0 = work.position.clone();
    const q0 = work.quaternion.clone();
    slotDots.forEach((d) => (d.visible = false));
    tween(
      260,
      (k) => {
        work.position.lerpVectors(p0, target.pos, k);
        work.quaternion.slerpQuaternions(q0, target.quat, k);
      },
      () => {
        // แทนใบที่พับด้วยกลีบที่ใช้ geometry ร่วม แล้วปักเข็ม
        const petal = makePetalMesh(petalGeo);
        petal.position.copy(target.pos);
        petal.quaternion.copy(target.quat);
        petal.scale.setScalar(target.scale);
        krathong.add(petal);
        krathong.remove(work);
        workGeo.dispose();
        placedObjs.push(petal);
        attach(angle, petal);
      },
      easeOut,
    );
  }

  function attach(angle: number, petal: THREE.Object3D) {
    const after = () => {
      placedRows[row] = [...rowPlaced(), angle];
      emitStats();
      // กระทงสะเทือนเล็กน้อยตอนกด
      tween(320, (k) => (shakeY = Math.sin(k * Math.PI) * 0.025), undefined, easeOut);
      if (rowPlaced().length < curRow().count) nextLeaf();
      else if (row < style.rows.length - 1) {
        row += 1;
        nextLeaf();
      } else finish();
    };
    if (!style.pins) {
      // ขนมปัง: กดแปะให้ติดกัน ไม่ใช้เข็ม
      tween(160, () => {}, () => {
        sound.soft();
        after();
      });
      return;
    }
    const pin = new THREE.Group();
    const shaft = new THREE.Mesh(pinShaftGeo, pinShaftMat);
    const head = new THREE.Mesh(pinHeadGeo, pinHeadMat);
    head.castShadow = true;
    pin.add(shaft, head);
    // จุดกลัด: กลางส่วนสี่เหลี่ยมล่างของกลีบ แปลงเป็นพิกัดของกลุ่มกระทง
    const at = new THREE.Vector3(0, 0.13, 0.03);
    petal.updateMatrix();
    at.applyMatrix4(petal.matrix);
    const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    pin.rotation.y = -angle;
    krathong.add(pin);
    placedObjs.push(pin);
    tween(
      240,
      (k) => pin.position.copy(at).addScaledVector(out, (1 - k) * 0.32),
      () => {
        sound.pin();
        after();
      },
      easeOut,
    );
  }

  function nextLeaf() {
    // ใบเปล่าที่ค้างอยู่ในมือ (ตอนเริ่ม/เริ่มใหม่) ต้องเอาออกก่อน ไม่อย่างนั้นจะลอยค้างกลางฉาก
    if (work.parent === holder) {
      holder.remove(work);
      workGeo.dispose();
    }
    workGeo = makeLeafGeometry();
    work = makePetalMesh(workGeo);
    work.add(hint);
    holder.add(work);
    resetWork();
    if (style.fold) {
      setPhase("foldFirst");
      tween(520, (k) => work.scale.setScalar(Math.max(0.001, k)), undefined, easeOutBack);
      return;
    }
    // กลีบขึ้นรูปมาแล้ว (ขนมปังกดพิมพ์): โผล่มาในมือแล้วลอยไปรอที่ขอบทันที
    hint.visible = false;
    work.rotation.y = 0;
    shapeLeaf(workGeo, 1, 1, 1);
    setPhase("flip");
    tween(420, (k) => work.scale.setScalar(Math.max(0.001, k)), () => flyToRim(), easeOutBack);
  }

  function finish() {
    hint.visible = false;
    doneAt = clockMs;
    sound.chime();
    setPhase("done");
  }

  // ── เลือกแบบกระทง ──────────────────────────────────────────────────────────

  function skin(pivot: THREE.Object3D) {
    const [f, b] = pivot.children as THREE.Mesh[];
    f.material = frontMat;
    b.material = backMat;
  }

  function applyStyle(id: StyleId) {
    style = STYLES[id];
    frontMat = petalMats[style.petal].front;
    backMat = petalMats[style.petal].back;
    base.material = baseMats[style.base];
    pad.visible = style.pad;
    skin(work);
  }

  /** กระทงตัวอย่างที่ทำเสร็จแล้วของแบบที่เลือก ให้หมุนดูก่อนเริ่มทำ */
  function buildPreview() {
    for (const o of previewObjs) krathong.remove(o);
    previewObjs.length = 0;
    style.rows.forEach((r, ri) => {
      for (let i = 0; i < r.count; i++) {
        const a = FRONT_ANGLE + ((i + r.offset) * TAU) / r.count;
        const pose = petalPose(a, 0, style.rows[ri]);
        const p = makePetalMesh(petalGeo);
        p.position.copy(pose.pos);
        p.quaternion.copy(pose.quat);
        p.scale.setScalar(pose.scale);
        krathong.add(p);
        previewObjs.push(p);
      }
    });
  }

  function setStyle(id: StyleId) {
    if (phase !== "choose") return;
    applyStyle(id);
    buildPreview();
    sound.rustle(0.6);
    emitStats();
  }

  function startBuild() {
    if (phase !== "choose") return;
    for (const o of previewObjs) krathong.remove(o);
    previewObjs.length = 0;
    placedRows = style.rows.map(() => []);
    row = 0;
    const r0 = krathong.rotation.y;
    const r1 = Math.round(r0 / TAU) * TAU;
    tween(600, (k) => (krathong.rotation.y = r0 + (r1 - r0) * k));
    holder.visible = true;
    goShot(SHOTS.build, 900);
    emitStats();
    nextLeaf();
  }

  function applyChooseShot() {
    const shot = camera.aspect > 1.15 ? SHOTS.choose : SHOTS.build;
    shotOff.copy(shot.off);
    shotAt.copy(shot.at);
  }

  function reset() {
    tweens = [];
    for (const o of placedObjs) krathong.remove(o);
    placedObjs.length = 0;
    placedRows = style.rows.map(() => []);
    row = 0;
    krathong.rotation.set(0, 0, 0);
    krathong.position.set(0, 0, 0);
    if (work.parent) work.parent.remove(work);
    workGeo.dispose();
    workGeo = makeLeafGeometry();
    work = makePetalMesh(workGeo);
    work.add(hint);
    holder.add(work);
    holder.visible = false;
    doneAt = -1;
    resetOfferings();
    applyChooseShot();
    userYaw = 0;
    userPitch = 0;
    userZoom = 1;
    resetWork();
    hint.visible = false;
    slotDots.forEach((d) => (d.visible = false));
    setPhase("choose");
    buildPreview();
    emitStats();
  }

  // ── ขั้น 03–06: ดอกไม้ ธูปเทียน อธิษฐาน ลอย ───────────────────────────────

  const kit = createOfferingKit();
  disposables.push(kit);
  const tmpV = new THREE.Vector3();
  let flowerKind: FlowerKind = "marigold";
  type Placed = { obj: THREE.Object3D; kind: FlowerKind; x: number; z: number };
  let flowers: Placed[] = [];
  let candleObj: THREE.Object3D | null = null;
  let incenseObjs: THREE.Object3D[] = [];
  let lit = 0; // ความแรงเปลวเทียน 0..1 (ช่วงอธิษฐานพุ่งเกิน 1 ได้)
  let incenseLit = 0; // จำนวนธูปที่ติดไฟแล้ว
  let floatAt = -1;
  let wishAt = -1;

  /** เลื่อนกล้องไปมุมใหม่จากตำแหน่งที่เห็นอยู่จริง ไม่กระตุก */
  function goShot(shot: { off: THREE.Vector3; at: THREE.Vector3 }, ms: number) {
    const fromAt = shotAt.clone();
    const fromOff = camera.position.clone().sub(shotAt).divideScalar(camDistScale);
    doneAt = -1;
    tween(ms, (k) => {
      shotAt.lerpVectors(fromAt, shot.at, k);
      shotOff.lerpVectors(fromOff, shot.off, k);
    });
  }

  // จุดเรืองแสงบนหน้าหยวก: วงดอกไม้ 8 จุด, จุดกลางสำหรับเทียน, 3 จุดสำหรับธูป
  const FLOWER_RING_R = 0.62;
  const INCENSE_SPOTS = [-Math.PI / 2 - 0.62, -Math.PI / 2, -Math.PI / 2 + 0.62].map((a) => ({ x: Math.cos(a) * 0.17, z: Math.sin(a) * 0.17, a }));
  const markerMat = keep(new THREE.SpriteMaterial({ map: coolGlow, color: 0xfff3c0, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  const markers = Array.from({ length: FLOWER_GOAL }, () => {
    const s = new THREE.Sprite(markerMat);
    s.scale.setScalar(0.2);
    s.visible = false;
    krathong.add(s);
    return s;
  });
  function flowerSlots() {
    return Array.from({ length: FLOWER_GOAL }, (_, i) => {
      const a = FRONT_ANGLE + (i / FLOWER_GOAL) * Math.PI * 2;
      return { x: Math.cos(a) * FLOWER_RING_R, z: Math.sin(a) * FLOWER_RING_R };
    });
  }
  function showMarkers(spots: { x: number; z: number }[]) {
    markers.forEach((m, i) => {
      const s = spots[i];
      m.visible = Boolean(s);
      if (s) m.position.set(s.x, BASE_TOP + 0.02, s.z);
    });
  }
  function refreshFlowerMarkers() {
    showMarkers(flowerSlots().filter((s) => !flowers.some((f) => Math.hypot(f.x - s.x, f.z - s.z) < 0.14)));
  }

  /** ตำแหน่งวางดอกจริง: ไม่ล้นขอบ ไม่ทับกลางที่เว้นไว้ปักเทียน และไม่ซ้อนดอกที่มีอยู่ */
  function flowerSpot(x: number, z: number) {
    const clampR = () => {
      const r = Math.hypot(x, z) || 0.001;
      const k = Math.min(0.84, Math.max(0.38, r)) / r;
      x *= k;
      z *= k;
    };
    clampR();
    for (let iter = 0; iter < 8; iter++) {
      let moved = false;
      for (const f of flowers) {
        const min = f.kind === "lotus" ? 0.2 : 0.15;
        const d = Math.hypot(x - f.x, z - f.z);
        if (d < min) {
          const nx = d > 1e-4 ? (x - f.x) / d : Math.cos(iter);
          const nz = d > 1e-4 ? (z - f.z) / d : Math.sin(iter);
          x = f.x + nx * min;
          z = f.z + nz * min;
          moved = true;
        }
      }
      clampR();
      if (!moved) break;
    }
    return { x, z };
  }

  function dropFlower(x: number, z: number) {
    if (flowers.length >= 16) return;
    const spot = flowerSpot(x, z);
    const obj = kit.flower(flowerKind);
    const size = flowerKind === "lotus" ? 1.15 : flowerKind === "rose" ? 1.25 : 1.3;
    obj.rotation.y = Math.random() * Math.PI * 2;
    obj.scale.setScalar(size);
    obj.position.set(spot.x, BASE_TOP + 0.7, spot.z);
    krathong.add(obj);
    flowers = [...flowers, { obj, kind: flowerKind, x: spot.x, z: spot.z }];
    refreshFlowerMarkers();
    tween(
      460,
      (k) => (obj.position.y = BASE_TOP + 0.7 * (1 - k) * (1 - k)),
      () => {
        sound.soft();
        // ยุบตัวนิดตอนแตะหยวก แล้วคืนรูป
        tween(260, (k) => obj.scale.set(size * (1 + 0.12 * Math.sin(k * Math.PI)), size * (1 - 0.18 * Math.sin(k * Math.PI)), size * (1 + 0.12 * Math.sin(k * Math.PI))), undefined, easeOut);
      },
      (x) => x,
    );
    emitStats();
    if (phase === "flowers" && flowers.length >= FLOWER_GOAL) {
      markers.forEach((m) => (m.visible = false));
      sound.chime();
      setPhase("flowersDone");
    }
  }

  function suggestedFlowerSpot() {
    const free = flowerSlots().find((s) => !flowers.some((f) => Math.hypot(f.x - s.x, f.z - s.z) < 0.14));
    if (free) return free;
    const a = Math.random() * Math.PI * 2;
    return { x: Math.cos(a) * 0.5, z: Math.sin(a) * 0.5 };
  }

  function toFlowers() {
    holder.visible = false;
    hint.visible = false;
    slotDots.forEach((d) => (d.visible = false));
    goShot(SHOTS.top, 1600);
    // หมุนกระทงกลับมุมเดิม ให้วงจุดดอกไม้เริ่มที่ด้านหน้าพอดี
    const r0 = krathong.rotation.y;
    const r1 = Math.round(r0 / (Math.PI * 2)) * Math.PI * 2;
    tween(1400, (k) => (krathong.rotation.y = r0 + (r1 - r0) * k));
    setPhase("flowers");
    refreshFlowerMarkers();
  }

  // เทียน ธูป เปลวไฟ
  const flameMat = keep(new THREE.SpriteMaterial({ map: keep(flameTexture()), depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  const flame = new THREE.Sprite(flameMat);
  const flameCore = new THREE.Sprite(flameMat);
  const flameHaloMat = keep(new THREE.SpriteMaterial({ map: warmGlow, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  const flameHalo = new THREE.Sprite(flameHaloMat);
  flameHalo.scale.setScalar(0.9);
  const candleLight = new THREE.PointLight(0xff9a40, 0, 4.5, 1.7);
  const tipMat = keep(new THREE.SpriteMaterial({ map: warmGlow, color: 0xff5a1a, depthWrite: false, blending: THREE.AdditiveBlending }));
  const spark = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: warmGlow, color: 0xffd28a, depthWrite: false, blending: THREE.AdditiveBlending })));
  spark.scale.setScalar(0.12);
  spark.visible = false;
  krathong.add(spark);

  function plantCandle() {
    if (candleObj) return;
    const c = kit.candle();
    c.position.set(0, BASE_TOP + 0.9, 0);
    c.scale.setScalar(1.25);
    const wickTop = kit.wickY + 0.02;
    flame.position.set(0, wickTop + 0.05, 0);
    flameCore.position.set(0, wickTop + 0.035, 0);
    flameHalo.position.set(0, wickTop + 0.05, 0);
    candleLight.position.set(0, wickTop + 0.06, 0);
    c.add(flame, flameCore, flameHalo, candleLight);
    krathong.add(c);
    candleObj = c;
    markers.forEach((m) => (m.visible = false));
    tween(
      560,
      (k) => (c.position.y = BASE_TOP + 0.9 * (1 - k) * (1 - k)),
      () => {
        sound.pin();
        emitStats();
        setPhase("incense");
        showMarkers(INCENSE_SPOTS);
      },
      (x) => x,
    );
  }

  function plantIncense() {
    const i = incenseObjs.length;
    if (i >= INCENSE_COUNT) return;
    const spot = INCENSE_SPOTS[i];
    const g = kit.incense();
    // เอนออกจากเทียนเล็กน้อย เหมือนปักธูปจริงที่ไม่ตั้งตรงเป๊ะ
    g.rotation.set(0, -spot.a + Math.PI / 2, 0, "YXZ");
    g.rotateX(-0.1);
    const tip = new THREE.Sprite(tipMat);
    tip.scale.setScalar(0.05);
    tip.position.y = kit.incenseTipY;
    tip.visible = false;
    g.add(tip);
    g.userData.tip = tip;
    g.position.set(spot.x, BASE_TOP + 0.7, spot.z);
    krathong.add(g);
    incenseObjs = [...incenseObjs, g];
    markers[i].visible = false;
    tween(
      380,
      (k) => (g.position.y = BASE_TOP - 0.06 + 0.76 * (1 - k) * (1 - k)),
      () => {
        sound.pin();
        emitStats();
        if (incenseObjs.length >= INCENSE_COUNT) {
          markers.forEach((m) => (m.visible = false));
          setPhase("light");
        }
      },
      (x) => x,
    );
  }

  function toCandle() {
    goShot(SHOTS.close, 1500);
    setPhase("candle");
    showMarkers([{ x: 0, z: 0 }]);
  }

  function lightCandle() {
    if (phase !== "light") return;
    setPhase("lighting");
    sound.strike();
    // ประกายไฟจากไม้ขีดลอยโค้งเข้าหาไส้เทียน
    const from = new THREE.Vector3(1.0, BASE_TOP + 0.9, 0.9);
    const to = new THREE.Vector3(0, BASE_TOP + (kit.wickY + 0.04) * 1.25, 0);
    spark.visible = true;
    tween(
      800,
      (k) => {
        spark.position.lerpVectors(from, to, k);
        spark.position.y += Math.sin(k * Math.PI) * 0.25;
        spark.scale.setScalar(0.1 + Math.random() * 0.06);
      },
      () => {
        spark.visible = false;
        tween(700, (k) => (lit = k), undefined, easeOut);
        // ธูปติดไฟทีละดอก
        incenseObjs.forEach((g, i) =>
          tween(500 + i * 280, () => {}, () => {
            (g.userData.tip as THREE.Sprite).visible = true;
            incenseLit = i + 1;
          }),
        );
        tween(1900, () => {}, () => setPhase("wish"));
      },
      easeInOut,
    );
  }

  // ควันธูป: sprite หมุนเวียน ลอยขึ้นช้า ๆ ขยายและจางหาย (พิกัดโลก ไม่ตามกระทง)
  const smokeMat = keep(new THREE.SpriteMaterial({ map: keep(smokeTexture()), depthWrite: false, opacity: 0 }));
  type Puff = { s: THREE.Sprite; born: number; vx: number; vz: number };
  const puffs: Puff[] = Array.from({ length: 42 }, () => {
    const s = new THREE.Sprite(smokeMat.clone());
    disposables.push(s.material);
    s.visible = false;
    scene.add(s);
    return { s, born: -1, vx: 0, vz: 0 };
  });
  let puffIdx = 0;
  let lastPuff = 0;

  // ประกายตอนอธิษฐาน
  const sparkleN = 70;
  const sparklePos = new Float32Array(sparkleN * 3);
  const sparkleGeo = keep(new THREE.BufferGeometry());
  sparkleGeo.setAttribute("position", new THREE.BufferAttribute(sparklePos, 3));
  const sparkleMat = keep(new THREE.PointsMaterial({ map: warmGlow, size: 0.07, color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
  sparkles.frustumCulled = false;
  krathong.add(sparkles);
  const sparkleSeed = Array.from({ length: sparkleN }, () => ({ a: Math.random() * Math.PI * 2, r: 0.1 + Math.random() * 0.7, sp: 0.25 + Math.random() * 0.5, d: Math.random() * 1.2 }));

  function makeWish() {
    if (phase !== "wish") return;
    setPhase("wishing");
    wishAt = clockMs;
    sound.chime();
    tween(900, (k) => (lit = 1 + 0.5 * Math.sin(k * Math.PI)), undefined, easeInOut);
    tween(3200, () => {}, () => {
      goShot(SHOTS.float, 1800);
      setPhase("float");
    });
  }

  // คลื่นวงน้ำ
  const rippleGeo = keep(new THREE.RingGeometry(0.94, 1, 96));
  type Ripple = { m: THREE.Mesh; born: number; r0: number };
  const ripples: Ripple[] = Array.from({ length: 14 }, () => {
    const mat = keep(new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    const m = new THREE.Mesh(rippleGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.015;
    m.visible = false;
    scene.add(m);
    return { m, born: -1, r0: 1 };
  });
  let rippleIdx = 0;
  let lastRipple = 0;
  function spawnRipple(x: number, z: number, r0: number) {
    const r = ripples[rippleIdx++ % ripples.length];
    r.born = clockMs;
    r.r0 = r0;
    r.m.position.x = x;
    r.m.position.z = z;
    r.m.visible = true;
  }

  function pushOff() {
    if (phase !== "float") return;
    setPhase("floating");
    sound.splash();
    floatAt = clockMs;
    followKrathong = true;
    [1.1, 1.25, 1.45].forEach((r0, i) => tween(i * 220 + 1, () => {}, () => spawnRipple(krathong.position.x, krathong.position.z, r0)));
    tween(8000, () => {}, () => setPhase("floated"));
  }

  function stepOfferings(t: number, dt: number) {
    // เปลวเทียน: สั่นไหวด้วยคลื่นหลายความถี่ ไม่ใช่สุ่มล้วน จึงดูเป็นธรรมชาติ
    const flick = 1 + Math.sin(t * 11) * 0.06 + Math.sin(t * 23.7) * 0.04 + Math.sin(t * 5.3) * 0.05;
    const L = lit * flick;
    flameMat.opacity = Math.min(1, lit);
    flame.scale.set(0.075 * Math.min(1.3, lit + 0.001), 0.17 * L, 1);
    flame.material.rotation = Math.sin(t * 3.1) * 0.06;
    flameCore.scale.set(0.035 * lit, 0.07 * L, 1);
    flameHaloMat.opacity = 0.42 * Math.min(1.3, L);
    candleLight.intensity = 5.5 * L;
    kit.waxMat.emissiveIntensity = 0.18 * Math.min(1, lit);
    // พอเทียนติด แสงจันทร์ลดลงนิด ให้แสงเทียนเด่น
    moonLight.intensity = 2.1 - 0.5 * Math.min(1, lit);

    for (const g of incenseObjs) {
      const tip = g.userData.tip as THREE.Sprite;
      if (tip.visible) tip.scale.setScalar(0.045 + Math.sin(t * 7 + g.id) * 0.01);
    }

    // ควัน
    if (incenseLit > 0 && clockMs - lastPuff > 170) {
      lastPuff = clockMs;
      const g = incenseObjs[puffIdx % incenseLit];
      const tip = g.userData.tip as THREE.Sprite;
      const p = puffs[puffIdx++ % puffs.length];
      tip.getWorldPosition(p.s.position);
      p.born = clockMs;
      p.vx = (Math.random() - 0.5) * 0.04;
      p.vz = (Math.random() - 0.5) * 0.04;
      p.s.visible = true;
    }
    for (const p of puffs) {
      if (p.born < 0) continue;
      const age = (clockMs - p.born) / 1000;
      if (age > 3.2) {
        p.born = -1;
        p.s.visible = false;
        continue;
      }
      p.s.position.y += dt * (0.16 - age * 0.02);
      p.s.position.x += dt * (p.vx + Math.sin(age * 2 + p.born) * 0.03);
      p.s.position.z += dt * p.vz;
      p.s.scale.setScalar(0.05 + age * 0.09);
      p.s.material.opacity = 0.3 * Math.min(1, age * 3) * (1 - age / 3.2);
      p.s.material.rotation = age * 0.4 + p.born;
    }

    // ประกายอธิษฐาน
    if (wishAt >= 0) {
      const w = (clockMs - wishAt) / 1000;
      sparkleMat.opacity = Math.max(0, Math.min(1, w * 2) * (1 - Math.max(0, w - 2.6) / 1.4));
      for (let i = 0; i < sparkleN; i++) {
        const s = sparkleSeed[i];
        const age = Math.max(0, w - s.d);
        const a = s.a + age * 1.6;
        const r = s.r * (1 - Math.min(0.7, age * 0.25));
        sparklePos[i * 3] = Math.cos(a) * r;
        sparklePos[i * 3 + 1] = BASE_TOP + 0.15 + age * s.sp;
        sparklePos[i * 3 + 2] = Math.sin(a) * r;
      }
      sparkleGeo.attributes.position.needsUpdate = true;
      if (w > 4.2) {
        wishAt = -1;
        sparkleMat.opacity = 0;
      }
    }

    // ลอยกระทง: ค่อย ๆ เร่งออกจากฝั่ง ส่ายซ้ายขวาตามกระแส ทิ้งคลื่นเป็นทาง
    if (floatAt >= 0) {
      const tau = (clockMs - floatAt) / 1000;
      const dist = 0.62 * (tau - (1 - Math.exp(-tau)));
      krathong.position.z = -dist;
      krathong.position.x = Math.sin(tau * 0.35) * 0.6 * (1 - Math.exp(-tau * 0.4));
      krathong.rotation.y += dt * 0.07;
      if (clockMs - lastRipple > 900 && tau < 30) {
        lastRipple = clockMs;
        spawnRipple(krathong.position.x, krathong.position.z, 1.08);
      }
    }
    for (const r of ripples) {
      if (r.born < 0) continue;
      const age = (clockMs - r.born) / 1000;
      if (age > 3) {
        r.born = -1;
        r.m.visible = false;
        continue;
      }
      r.m.scale.setScalar(r.r0 + age * 0.55);
      (r.m.material as THREE.MeshBasicMaterial).opacity = 0.22 * (1 - age / 3);
    }
  }

  function resetOfferings() {
    for (const f of flowers) krathong.remove(f.obj);
    flowers = [];
    if (candleObj) krathong.remove(candleObj);
    candleObj = null;
    for (const g of incenseObjs) krathong.remove(g);
    incenseObjs = [];
    lit = 0;
    incenseLit = 0;
    floatAt = -1;
    wishAt = -1;
    followKrathong = false;
    sparkleMat.opacity = 0;
    spark.visible = false;
    markers.forEach((m) => (m.visible = false));
    for (const p of puffs) {
      p.born = -1;
      p.s.visible = false;
    }
    for (const r of ripples) {
      r.born = -1;
      r.m.visible = false;
    }
  }

  // ── การควบคุม ───────────────────────────────────────────────────────────────

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let drag: { x: number; y: number; i: 0 | 1; start: number } | null = null;
  let downAt: { x: number; y: number } | null = null;

  function angleAt(e: PointerEvent): number | null {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([topHit, rimHit], false)[0];
    if (!hit) return null;
    const local = krathong.worldToLocal(hit.point.clone());
    return Math.atan2(local.z, local.x);
  }

  /** จุดที่แตะบนหน้าหยวก ในพิกัดของกระทง (เผื่อขอบให้แตะโดนง่ายขึ้นเล็กน้อย) */
  function topPointAt(e: PointerEvent): { x: number; z: number } | null {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(topHit, false)[0];
    if (!hit) return null;
    const local = krathong.worldToLocal(hit.point.clone());
    return { x: local.x, z: local.z };
  }

  // หมุนกล้อง: ลากบนจอ (เมาส์ซ้าย/นิ้ว) ในขั้นที่ไม่ได้ใช้การลากทำอย่างอื่น
  // หรือคลิกขวาลากได้ทุกขั้น (รวมตอนพับใบ) · แตะสั้น ๆ ยังเป็นการวางของเหมือนเดิม
  let orbitDrag: { x: number; y: number; moved: boolean } | null = null;

  function onDown(e: PointerEvent) {
    sound.unlock();
    downAt = { x: e.clientX, y: e.clientY };
    const folding = phase === "foldFirst" || phase === "foldSecond";
    if (e.button === 2 || (e.button === 0 && !folding && phase !== "float")) {
      orbitDrag = { x: e.clientX, y: e.clientY, moved: false };
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (folding) {
      const i = phase === "foldFirst" ? 0 : 1;
      drag = { x: e.clientX, y: e.clientY, i, start: foldT[i] };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    }
  }

  function onMove(e: PointerEvent) {
    if (orbitDrag) {
      const dx = e.clientX - orbitDrag.x;
      const dy = e.clientY - orbitDrag.y;
      if (!orbitDrag.moved && Math.hypot(e.clientX - (downAt?.x ?? 0), e.clientY - (downAt?.y ?? 0)) < 8) return;
      orbitDrag.moved = true;
      canvas.style.cursor = "grabbing";
      userYaw -= dx * 0.009;
      userPitch = Math.min(0.9, Math.max(-0.6, userPitch + dy * 0.006));
      orbitDrag.x = e.clientX;
      orbitDrag.y = e.clientY;
      return;
    }
    if (drag) {
      const r = canvas.getBoundingClientRect();
      const span = Math.min(r.width, r.height) * 0.32;
      // มุมซ้ายจอพับไปทางขวา-ลง มุมขวาจอพับไปทางซ้าย-ลง
      const sx = drag.i === 0 ? 1 : -1;
      const along = ((e.clientX - drag.x) * sx + (e.clientY - drag.y)) * Math.SQRT1_2;
      const t = Math.min(1, Math.max(0, drag.start + along / span));
      if (Math.abs(t - foldT[drag.i]) > 0.18) sound.rustle(0.35);
      foldT[drag.i] = t;
      applyFold();
      events.onFold(t);
      return;
    }
    if (phase === "place") {
      const a = angleAt(e);
      if (a !== null) hoverAngle = a;
    }
  }

  function onUp(e: PointerEvent) {
    if (orbitDrag) {
      const moved = orbitDrag.moved;
      orbitDrag = null;
      setPhase(phase); // คืนรูปเคอร์เซอร์ของขั้นนี้
      if (moved || e.button === 2) {
        downAt = null;
        return;
      }
    }
    if (drag) {
      const i = drag.i;
      drag = null;
      canvas.style.cursor = "grab";
      if (foldT[i] >= COMMIT_AT) finishFold(i);
      else {
        const from = foldT[i];
        tween(
          280,
          (k) => {
            foldT[i] = from * (1 - k);
            applyFold();
            events.onFold(foldT[i]);
          },
          undefined,
          easeOutBack,
        );
      }
      return;
    }
    const isTap = downAt !== null && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 12;
    if (phase === "place" && isTap) {
      const a = angleAt(e);
      if (a !== null) {
        hoverAngle = a;
        shownAngle = snap(a);
        commitPlacement();
      }
    } else if ((phase === "flowers" || phase === "flowersDone") && isTap) {
      const p = topPointAt(e);
      if (p) dropFlower(p.x, p.z);
    } else if (phase === "candle" && isTap) {
      if (topPointAt(e)) plantCandle();
    } else if (phase === "incense" && isTap) {
      if (topPointAt(e)) plantIncense();
    } else if (phase === "light" && isTap) {
      lightCandle();
    } else if (phase === "float" && downAt && (isTap || downAt.y - e.clientY > 30)) {
      // ปัดขึ้น (หรือแตะ) เพื่อผลักกระทงออกจากฝั่ง
      pushOff();
    }
    downAt = null;
  }

  const onContext = (e: Event) => e.preventDefault();
  // ล้อเมาส์ซูมเฉพาะตอนเต็มจอหรือกด Ctrl ไม่อย่างนั้นจะไปแย่งการเลื่อนหน้าเว็บ
  const onWheel = (e: WheelEvent) => {
    if (!document.fullscreenElement && !e.ctrlKey) return;
    e.preventDefault();
    userZoom = Math.min(1.6, Math.max(0.6, userZoom * Math.exp(e.deltaY * 0.0012)));
  };
  canvas.addEventListener("contextmenu", onContext);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  // ── วาดภาพ ────────────────────────────────────────────────────────────────

  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  function buildComposer(w: number, h: number) {
    composer?.dispose();
    composer = null;
    if (!high) return;
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.55, 0.5, 0.86);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  let width = 1;
  let height = 1;
  function resize() {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // จอแนวตั้ง (มือถือ): ถอยกล้องให้ฐานกระทงพอดีความกว้าง
    camDistScale = camera.aspect < 1 ? 1 + (1 - camera.aspect) * 0.95 : 1;
    camera.position.copy(shotAt).add(camOff.copy(shotOff).multiplyScalar(camDistScale));
    camera.lookAt(shotAt);
    camera.updateProjectionMatrix();
    if (composer) composer.setSize(width, height);
    else buildComposer(width, height);
    placeHolder();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();
  resetWork();
  hint.visible = false;
  applyChooseShot();
  buildPreview();
  emitStats();
  setPhase("choose");

  // วัดเฟรมช่วงแรก: ถ้าเครื่องไม่ไหวให้ลดคุณภาพ ครั้งเดียว
  const frameSamples: number[] = [];
  function degrade() {
    high = false;
    composer?.dispose();
    composer = null;
    renderer.setPixelRatio(1);
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.map?.dispose();
    moonLight.shadow.map = null;
    renderer.setSize(width, height, false);
  }

  let raf = 0;
  let last = performance.now();
  const clock0 = last;
  const tmpPose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clockMs = now - clock0;
    const t = clockMs / 1000;

    if (frameSamples.length < 120 && clockMs > 1500) {
      frameSamples.push(dt * 1000);
      if (frameSamples.length === 120 && high) {
        const avg = frameSamples.reduce((a, b) => a + b, 0) / frameSamples.length;
        if (avg > 30) degrade();
      }
    }

    // tweens
    // tween ที่ done() สร้างใหม่จะถูก push เข้า tweens ชุดใหม่ และเริ่มเดินเฟรมถัดไป
    const running = tweens;
    tweens = [];
    for (const tw of running) {
      const k = Math.min(1, (clockMs - tw.t0) / tw.dur);
      tw.step(tw.ease(k));
      if (k >= 1) tw.done?.();
      else tweens.push(tw);
    }

    water.material.uniforms.time.value += dt * 0.32;

    // กระทงโคลงตามคลื่น
    const motion = reducedMotion ? 0.25 : 1;
    krathong.position.y = Math.sin(t * 1.1) * 0.018 * motion - shakeY;
    krathong.rotation.x = Math.sin(t * 0.8) * 0.018 * motion;
    krathong.rotation.z = Math.cos(t * 0.65) * 0.02 * motion;
    if (doneAt >= 0) {
      const k = Math.min(1, (clockMs - doneAt) / 1600);
      krathong.rotation.y -= dt * 0.28 * easeOut(k) * (reducedMotion ? 0.3 : 1);
    }

    // ตอนเลือกแบบ: กระทงตัวอย่างหมุนช้า ๆ ให้เห็นรอบด้าน (หยุดเมื่อผู้ใช้ลากหมุนเอง)
    if (phase === "choose" && !orbitDrag) krathong.rotation.y += dt * 0.22 * motion;

    // ใบที่กำลังพับโยกเบา ๆ เหมือนถืออยู่ในมือ
    if (phase === "foldFirst" || phase === "foldSecond") {
      holder.rotation.z = Math.sin(t * 0.9) * 0.02 * motion;
      holder.position.y += (Math.sin(t * 1.3) * 0.0006) * motion;
      // จุดบอกตำแหน่งมุมที่ต้องจับ: เต้นเป็นจังหวะจนกว่าจะเริ่มลาก
      const pulse = drag ? 0.6 : 0.5 + 0.5 * Math.sin(t * 4.2);
      hint.scale.setScalar(0.16 + pulse * 0.06);
      hint.material.opacity = 0.65 + pulse * 0.35;
    }

    // กลีบที่ลอยรอกลัด: ไหลตามมุมที่เล็งอย่างนุ่มนวล + ดูดเข้าช่อง
    if (phase === "place") {
      const targetAngle = snap(hoverAngle);
      let d = targetAngle - shownAngle;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      shownAngle += d * Math.min(1, dt * 10);
      const pose = petalPose(shownAngle, 1);
      tmpPose.pos.copy(pose.pos);
      tmpPose.pos.y += Math.sin(t * 2.4) * 0.025;
      work.position.lerp(tmpPose.pos, Math.min(1, dt * 12));
      work.quaternion.slerp(pose.quat, Math.min(1, dt * 12));
      slotMat.opacity = 0.55 + Math.sin(t * 4) * 0.35;
    }

    // เทียนกระทงไกล ๆ: ลอยช้า ๆ วูบไหว
    for (const f of far) {
      f.s.position.x += f.speed * dt;
      if (f.s.position.x > 22) f.s.position.x = -22;
      f.core.position.x = f.s.position.x;
      f.s.position.y = f.core.position.y = 0.18 + Math.sin(t * 1.2 + f.phase) * 0.03;
      f.s.material.opacity = 0.75;
      f.s.scale.setScalar(1.25 + Math.sin(t * 9 + f.phase) * 0.06 + Math.sin(t * 23 + f.phase * 3) * 0.03);
    }

    for (let i = 0; i < fireflyCount; i++) {
      const s = ffSeed[i];
      ffPos[i * 3] = s.x + Math.sin(t * 0.3 + s.p) * 0.9;
      ffPos[i * 3 + 1] = s.y + Math.sin(t * 0.7 + s.p * 2) * 0.3;
      ffPos[i * 3 + 2] = s.z + Math.cos(t * 0.25 + s.p) * 0.9;
    }
    ffGeo.attributes.position.needsUpdate = true;
    (fireflies.material as THREE.PointsMaterial).opacity = 0.6 + Math.sin(t * 1.7) * 0.25;

    stepOfferings(t, dt);

    // กล้องส่ายเบามาก ให้ฉากมีชีวิต
    if (followKrathong) {
      // ตามแค่ครึ่งทาง: กล้องค่อย ๆ หันตาม แต่กระทงยังดูไกลออกไปเรื่อย ๆ
      tmpV.copy(krathong.position).multiplyScalar(0.45).add(SHOTS.float.at);
      shotAt.lerp(tmpV, Math.min(1, dt * 1.6));
    }
    const sway = reducedMotion ? 0 : 1;
    sph.setFromVector3(camOff.copy(shotOff).multiplyScalar(camDistScale * userZoom));
    sph.theta += userYaw;
    sph.phi = Math.min(1.3, Math.max(0.18, sph.phi - userPitch));
    const camPos = tmpV.setFromSpherical(sph).add(shotAt);
    camPos.x += Math.sin(t * 0.12) * 0.08 * sway;
    camPos.y += Math.sin(t * 0.17) * 0.04 * sway;
    if (doneAt >= 0) {
      const k = easeInOut(Math.min(1, (clockMs - doneAt) / 2400));
      camPos.lerp(shotAt, 0.18 * k);
    }
    camera.position.copy(camPos);
    camera.lookAt(shotAt);
    // ใบที่กำลังพับตามมาอยู่หน้ากล้องเสมอ แม้ผู้ใช้หมุนกล้องไปแล้ว
    if (work.parent === holder) placeHolder();

    if (composer) composer.render();
    else renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  const onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    events.onFailure();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    reset,
    setSound(on) {
      sound.setOn(on);
    },
    primaryAction() {
      sound.unlock();
      if (phase === "foldFirst") finishFold(0);
      else if (phase === "foldSecond") finishFold(1);
      else if (phase === "place") {
        shownAngle = snap(hoverAngle);
        commitPlacement();
      } else if (phase === "done") toFlowers();
      else if (phase === "flowers") {
        const s = suggestedFlowerSpot();
        dropFlower(s.x, s.z);
      } else if (phase === "flowersDone") toCandle();
      else if (phase === "candle") plantCandle();
      else if (phase === "incense") plantIncense();
      else if (phase === "light") lightCandle();
      else if (phase === "wish") makeWish();
      else if (phase === "float") pushOff();
      else if (phase === "floated") reset();
    },
    nudge(dir) {
      if (phase !== "place") return;
      hoverAngle = wrapAngle(snap(hoverAngle) - dir * (TAU / curRow().count));
    },
    nextStep() {
      if (phase === "done") toFlowers();
      else if (phase === "flowersDone") toCandle();
    },
    setFlower(kind) {
      flowerKind = kind;
    },
    makeWish,
    setStyle,
    startBuild,
    orbit(dYaw, dPitch = 0) {
      const y0 = userYaw;
      const p0 = userPitch;
      tween(450, (k) => {
        userYaw = y0 + dYaw * k;
        userPitch = Math.min(0.9, Math.max(-0.6, p0 + dPitch * k));
      });
    },
    zoom(f) {
      const z0 = userZoom;
      const z1 = Math.min(1.6, Math.max(0.6, z0 * f));
      tween(300, (k) => (userZoom = z0 + (z1 - z0) * k));
    },
    resetView() {
      const y0 = Math.atan2(Math.sin(userYaw), Math.cos(userYaw));
      const p0 = userPitch;
      const z0 = userZoom;
      tween(650, (k) => {
        userYaw = y0 * (1 - k);
        userPitch = p0 * (1 - k);
        userZoom = z0 + (1 - z0) * k;
      });
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("contextmenu", onContext);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("webglcontextlost", onLost);
      sound.dispose();
      workGeo.dispose();
      composer?.dispose();
      for (const d of disposables) d.dispose();
      water.material.uniforms.mirrorSampler?.value?.dispose?.();
      renderer.dispose();
      canvas.remove();
    },
  };
}
