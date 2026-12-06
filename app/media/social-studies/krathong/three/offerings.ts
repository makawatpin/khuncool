// ของประดับกระทงขั้น 03–04: ดอกไม้ เทียน ธูป — สร้างด้วยโค้ดทั้งหมด
//
// กลีบดอกทุกชนิดมาจากฟังก์ชันเดียว (petalGeometry) ปรับรูปทรงด้วยพารามิเตอร์
// แต่ละดอกเป็น InstancedMesh เดียว: ดาวเรือง 90 กลีบก็ยังเป็น draw call เดียว

import * as THREE from "three";

export type FlowerKind = "marigold" | "rose" | "lotus";

type PetalShape = {
  len: number;
  width: number;
  /** ขอบกลีบงอขึ้นเป็นถ้วย */
  cup: number;
  /** ปลายกลีบม้วนออก (+) หรือหุบเข้า (-) */
  curl: number;
  /** 0 = ปลายมน 1 = ปลายแหลม */
  point: number;
  ruffle: number;
  base: THREE.ColorRepresentation;
  tip: THREE.ColorRepresentation;
};

/** กลีบหนึ่งกลีบ: โคนอยู่ที่จุดกำเนิด ยาวไปทาง +y ด้านในหันไปทาง +z */
function petalGeometry(s: PetalShape) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 10);
  g.translate(0, 0.5, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cb = new THREE.Color(s.base);
  const ct = new THREE.Color(s.tip);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2; // -1..1
    const v = pos.getY(i); // 0..1
    // ความกว้างตามความยาว: โคนแคบ กลางกว้าง ปลายมนหรือแหลม
    const round = Math.sqrt(Math.max(0, Math.sin(Math.PI * (0.12 + 0.88 * v))));
    const sharp = Math.sin(Math.PI * v) * (1 - 0.35 * v);
    const w = (round * (1 - s.point) + sharp * s.point) * (0.35 + 0.65 * Math.min(1, v * 3));
    const x = u * w * s.width * 0.5;
    const y = v * s.len;
    const z = s.cup * s.width * u * u * 0.5 - s.curl * s.len * v * v + Math.sin(u * 7 + v * 9) * s.ruffle * v;
    pos.setXYZ(i, x, y, z);
    c.copy(cb).lerp(ct, Math.pow(v, 0.8));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export function createOfferingKit() {
  const owned: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (owned.push(x), x);

  const marigoldGeo = keep(petalGeometry({ len: 0.075, width: 0.055, cup: 0.4, curl: -0.1, point: 0, ruffle: 0.004, base: 0xd9530a, tip: 0xffb21c }));
  const roseGeo = keep(petalGeometry({ len: 0.1, width: 0.1, cup: 0.9, curl: -0.25, point: 0, ruffle: 0.002, base: 0x5c0712, tip: 0xc8162c }));
  const lotusGeo = keep(petalGeometry({ len: 0.2, width: 0.095, cup: 0.7, curl: 0.06, point: 1, ruffle: 0, base: 0xfff4f0, tip: 0xe6629a }));
  const sepalGeo = keep(petalGeometry({ len: 0.07, width: 0.05, cup: 0.3, curl: 0.2, point: 1, ruffle: 0, base: 0x1f4d12, tip: 0x3f7a22 }));

  const petalMat = keep(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffe0c0), side: THREE.DoubleSide }));
  const velvetMat = keep(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(0xff6070), side: THREE.DoubleSide }));
  const lotusMat = keep(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color(0xffd0e0), clearcoat: 0.25, side: THREE.DoubleSide }));
  const podMat = keep(new THREE.MeshStandardMaterial({ color: 0xe0bf3c, roughness: 0.6 }));
  const podGeo = keep(new THREE.CylinderGeometry(0.035, 0.028, 0.03, 20));

  const up = new THREE.Vector3(0, 1, 0);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const n = new THREE.Vector3();

  /** กลีบ i ของดอกแบบเรียงวง: หมุนรอบแกนตั้งด้วยมุม a แล้วเอนออกด้วยมุม tilt */
  function ringPose(a: number, tilt: number, r: number, y: number, scale: number) {
    q.setFromEuler(new THREE.Euler(0, a, 0));
    // เอนออก: หมุนรอบแกน x ของกลีบ ให้ปลายกลีบ (+y) เอนไปทาง -z (ด้านนอก) และด้านใน (+z) หันเข้าแกน
    q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -tilt);
    q.multiply(q2);
    p.set(Math.sin(a) * -r, y, Math.cos(a) * -r);
    s.setScalar(scale);
    return m.compose(p, q, s);
  }

  function marigold() {
    const count = 96;
    const mesh = new THREE.InstancedMesh(marigoldGeo, petalMat, count);
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // จุดบนครึ่งทรงกลมแบบ Fibonacci: กลีบเล็ก ๆ ชี้ออกจากศูนย์กลางรอบทิศ ได้ดอกกลมฟู
      const k = (i + 0.5) / count;
      const phi = Math.acos(1 - k * 1.15);
      const theta = i * 2.39996;
      n.set(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
      q.setFromUnitVectors(up, n);
      q2.setFromAxisAngle(up, Math.random() * Math.PI * 2);
      q.multiply(q2);
      p.copy(n).multiplyScalar(0.035).add(new THREE.Vector3(0, 0.045, 0));
      s.setScalar(0.85 + Math.random() * 0.35 - k * 0.15);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      col.setHSL(0.07 + Math.random() * 0.035, 1, 0.5 + Math.random() * 0.08);
      mesh.setColorAt(i, col);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function rose() {
    const count = 26;
    const g = new THREE.Group();
    const mesh = new THREE.InstancedMesh(roseGeo, velvetMat, count);
    for (let i = 0; i < count; i++) {
      // กลีบใน ๆ เล็กและตั้งชัน ค่อย ๆ ใหญ่และบานออกเป็นเกลียวมุมทอง
      const k = i / (count - 1);
      mesh.setMatrixAt(i, ringPose(i * 2.39996, 0.08 + k * k * 1.05, 0.004 + k * 0.03, 0.02 - k * 0.012, 0.35 + k * 0.75));
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const sepals = new THREE.InstancedMesh(sepalGeo, petalMat, 5);
    for (let i = 0; i < 5; i++) sepals.setMatrixAt(i, ringPose((i / 5) * Math.PI * 2 + 0.3, 1.35, 0.02, 0.005, 1));
    g.add(mesh, sepals);
    return g;
  }

  function lotus() {
    const g = new THREE.Group();
    const layers = [
      { n: 8, tilt: 1.12, r: 0.03, off: 0, sc: 1 },
      { n: 8, tilt: 0.7, r: 0.022, off: Math.PI / 8, sc: 0.92 },
      { n: 6, tilt: 0.3, r: 0.014, off: 0.2, sc: 0.78 },
    ];
    const total = layers.reduce((a, l) => a + l.n, 0);
    const mesh = new THREE.InstancedMesh(lotusGeo, lotusMat, total);
    let i = 0;
    layers.forEach((l, li) => {
      for (let j = 0; j < l.n; j++) mesh.setMatrixAt(i++, ringPose(l.off + (j / l.n) * Math.PI * 2, l.tilt, l.r, 0.01 + li * 0.008, l.sc));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const pod = new THREE.Mesh(podGeo, podMat);
    pod.position.y = 0.035;
    g.add(mesh, pod);
    return g;
  }

  // ── เทียนและธูป ──────────────────────────────────────────────────────────

  const waxMat = keep(
    new THREE.MeshPhysicalMaterial({ color: 0xf7ecd2, roughness: 0.42, sheen: 0.6, sheenColor: new THREE.Color(0xffe2b0), emissive: 0xff9a3c, emissiveIntensity: 0 }),
  );
  const candleGeo = keep(new THREE.CylinderGeometry(0.055, 0.06, 0.3, 32));
  candleGeo.translate(0, 0.15, 0);
  // ขอบบนเทียนที่ละลายเป็นแอ่ง
  const rimGeo = keep(new THREE.TorusGeometry(0.05, 0.008, 8, 32));
  const wickGeo = keep(new THREE.CylinderGeometry(0.003, 0.003, 0.035, 6));
  const wickMat = keep(new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.9 }));

  function candle() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(candleGeo, waxMat);
    body.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, waxMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.298;
    const wick = new THREE.Mesh(wickGeo, wickMat);
    wick.position.y = 0.315;
    g.add(body, rim, wick);
    return g;
  }

  const stickGeo = keep(new THREE.CylinderGeometry(0.0045, 0.0045, 0.5, 6));
  stickGeo.translate(0, 0.25, 0);
  const coatGeo = keep(new THREE.CylinderGeometry(0.009, 0.0075, 0.3, 8));
  coatGeo.translate(0, 0.35, 0);
  const stickMat = keep(new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.8 }));
  const coatMat = keep(new THREE.MeshStandardMaterial({ color: 0x7c2416, roughness: 0.95 }));

  function incense() {
    const g = new THREE.Group();
    const stick = new THREE.Mesh(stickGeo, stickMat);
    const coat = new THREE.Mesh(coatGeo, coatMat);
    stick.castShadow = coat.castShadow = true;
    g.add(stick, coat);
    return g;
  }

  return {
    flower(kind: FlowerKind): THREE.Object3D {
      return kind === "marigold" ? marigold() : kind === "rose" ? rose() : lotus();
    },
    candle,
    incense,
    /** ปลายธูปอยู่ที่ความสูงนี้ (พิกัดของแท่งธูป) */
    incenseTipY: 0.5,
    /** ไส้เทียนอยู่ที่ความสูงนี้ (พิกัดของเทียน) */
    wickY: 0.335,
    waxMat,
    dispose() {
      for (const o of owned) o.dispose();
    },
  };
}

/** เปลวไฟ: หยดน้ำยาว แกนขาว ขอบส้ม โคนฟ้าจาง ๆ แบบเปลวเทียนจริง */
export function flameTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.save();
  g.translate(32, 84);
  g.scale(1, 2.1);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, 30);
  grd.addColorStop(0, "rgba(255,255,240,1)");
  grd.addColorStop(0.28, "rgba(255,226,140,0.95)");
  grd.addColorStop(0.6, "rgba(255,140,40,0.55)");
  grd.addColorStop(1, "rgba(255,60,0,0)");
  g.fillStyle = grd;
  g.beginPath();
  g.arc(0, 0, 30, 0, Math.PI * 2);
  g.fill();
  g.restore();
  const blue = g.createRadialGradient(32, 112, 0, 32, 112, 10);
  blue.addColorStop(0, "rgba(90,140,255,0.55)");
  blue.addColorStop(1, "rgba(90,140,255,0)");
  g.fillStyle = blue;
  g.fillRect(0, 96, 64, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** ควันธูป: ก้อนนุ่มสีเทาอมฟ้า */
export function smokeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(220,226,240,0.5)");
  grd.addColorStop(1, "rgba(220,226,240,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
