// พื้นผิวทุกชิ้นวาดด้วยโค้ดบน canvas — ไม่ต้องโหลดรูป ไม่มีไฟล์ใหม่ใน public/
// ทุกฟังก์ชันใช้ตัวสุ่มที่ตั้ง seed ได้ เพื่อให้หน้าตาเหมือนเดิมทุกครั้งที่เปิด

import * as THREE from "three";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

function colorTex(c: HTMLCanvasElement, aniso: number) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function dataTex(c: HTMLCanvasElement, aniso: number) {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = aniso;
  return t;
}

/**
 * ใบตอง: เส้นใบขนานกันพาดขวางแถบ (ใบตองจริงมีเส้นใบแยกจากก้านกลางออกไปเป็นแนวขนาน)
 * front = ผิวบนมันวาวเขียวเข้ม · back = ผิวล่างนวลอ่อน · bump = ร่องเส้นใบ
 */
export function leafTextures(aniso: number) {
  const W = 512;
  const H = 1024;
  const r = rng(11);
  const veins: { y: number; w: number; a: number }[] = [];
  for (let y = -40; y < H + 40; ) {
    const w = 1 + r() * 2.2;
    veins.push({ y, w, a: 0.35 + r() * 0.65 });
    y += 5 + r() * 9;
  }
  const slope = 0.32; // เส้นใบเฉียงเล็กน้อยตามแนวตัดแถบ

  const paint = (base: [string, string, string], line: string, lineAlpha: number, speck: string) => {
    const { c, g } = canvas(W, H);
    const grd = g.createLinearGradient(0, 0, W, H);
    grd.addColorStop(0, base[0]);
    grd.addColorStop(0.55, base[1]);
    grd.addColorStop(1, base[2]);
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    // แถบสีอ่อนเข้มเป็นริ้วใหญ่ ให้ใบไม่เรียบเหมือนพลาสติก
    for (let i = 0; i < 26; i++) {
      const y = r() * H;
      g.fillStyle = `rgba(${r() < 0.5 ? "255,255,210" : "0,30,0"},${0.025 + r() * 0.04})`;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y + W * slope);
      g.lineTo(W, y + W * slope + 10 + r() * 40);
      g.lineTo(0, y + 10 + r() * 40);
      g.fill();
    }
    g.strokeStyle = line;
    for (const v of veins) {
      g.globalAlpha = lineAlpha * v.a;
      g.lineWidth = v.w;
      g.beginPath();
      g.moveTo(0, v.y);
      g.lineTo(W, v.y + W * slope);
      g.stroke();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 900; i++) {
      g.fillStyle = speck;
      g.globalAlpha = r() * 0.12;
      g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
    }
    g.globalAlpha = 1;
    // ขอบใบที่ฉีกออกมาซีดกว่าเนื้อใบ
    const edge = g.createLinearGradient(0, 0, W, 0);
    edge.addColorStop(0, "rgba(220,235,160,0.35)");
    edge.addColorStop(0.03, "rgba(220,235,160,0)");
    edge.addColorStop(0.97, "rgba(220,235,160,0)");
    edge.addColorStop(1, "rgba(220,235,160,0.35)");
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);
    return c;
  };

  const front = paint(["#2f6b1f", "#3d8526", "#2a5e1b"], "#a8d870", 0.28, "#0b2a06");
  const back = paint(["#8fb86a", "#a2c67c", "#86ae61"], "#e6f5c8", 0.4, "#355e22");

  const { c: bump, g } = canvas(W, H);
  g.fillStyle = "#808080";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "#ffffff";
  for (const v of veins) {
    g.globalAlpha = 0.5 * v.a;
    g.lineWidth = v.w;
    g.beginPath();
    g.moveTo(0, v.y);
    g.lineTo(W, v.y + W * slope);
    g.stroke();
  }
  g.globalAlpha = 1;

  return {
    front: colorTex(front, aniso),
    back: colorTex(back, aniso),
    bump: dataTex(bump, aniso),
  };
}

/** หน้าตัดหยวกกล้วย: กาบซ้อนเป็นวงรอบ มีรูอากาศเรียงตามวง และแกนกลางนวลกว่า */
export function trunkTopTexture(aniso: number) {
  const S = 1024;
  const r = rng(23);
  const { c, g } = canvas(S, S);
  const cx = S / 2;
  const R = S / 2;
  const base = g.createRadialGradient(cx, cx, 0, cx, cx, R);
  base.addColorStop(0, "#f4f1d6");
  base.addColorStop(0.55, "#e8e6bf");
  base.addColorStop(0.9, "#d3dba0");
  base.addColorStop(1, "#7fa64a");
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  // กาบใบแต่ละชั้น: วงไม่กลมสนิท ความหนาไม่เท่ากัน
  let rad = R * 0.06;
  while (rad < R * 0.97) {
    const wob = r() * 6;
    g.strokeStyle = `rgba(${130 + r() * 40},${150 + r() * 30},${70 + r() * 30},${0.35 + r() * 0.3})`;
    g.lineWidth = 1.2 + r() * 2.2;
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      const rr = rad + Math.sin(a * 3 + wob) * 2.5 + Math.sin(a * 7 + wob * 2) * 1.2;
      const x = cx + Math.cos(a) * rr;
      const y = cx + Math.sin(a) * rr;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    // รูอากาศ (aerenchyma) เรียงตามวง
    const holes = Math.floor(rad / 9);
    for (let i = 0; i < holes; i++) {
      if (r() < 0.35) continue;
      const a = (i / holes) * Math.PI * 2 + r() * 0.05;
      const hr = rad + 4 + r() * 3;
      g.fillStyle = `rgba(150,160,95,${0.25 + r() * 0.25})`;
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * hr, cx + Math.sin(a) * hr, 1.6 + r() * 1.8, 1.2 + r(), a, 0, Math.PI * 2);
      g.fill();
    }
    rad += 11 + r() * 16;
  }
  // ความชื้นตรงกลาง
  const wet = g.createRadialGradient(cx * 0.92, cx * 0.9, 0, cx, cx, R * 0.5);
  wet.addColorStop(0, "rgba(255,255,240,0.35)");
  wet.addColorStop(1, "rgba(255,255,240,0)");
  g.fillStyle = wet;
  g.fillRect(0, 0, S, S);
  return colorTex(c, aniso);
}

/** ผิวข้างหยวกกล้วย: เขียวนวล มีเส้นเสี้ยนตามยาว */
export function trunkSideTexture(aniso: number) {
  const W = 1024;
  const H = 256;
  const r = rng(37);
  const { c, g } = canvas(W, H);
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "#b9cf86");
  grd.addColorStop(0.5, "#cfdc9e");
  grd.addColorStop(1, "#9fbb6b");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++) {
    const x = r() * W;
    g.strokeStyle = r() < 0.5 ? "rgba(90,120,40,0.25)" : "rgba(245,250,215,0.3)";
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + (r() - 0.5) * 6, H);
    g.stroke();
  }
  // รอยกาบเหลื่อมกันเป็นช่วง ๆ
  for (let i = 0; i < 9; i++) {
    const x = r() * W;
    g.fillStyle = "rgba(60,90,30,0.18)";
    g.fillRect(x, 0, 2 + r() * 3, H);
  }
  const t = colorTex(c, aniso);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/**
 * normal map ของผิวน้ำที่ต่อกันได้ไร้รอยต่อ: รวมคลื่น sin หลายความถี่ที่เป็นจำนวนเต็มรอบ
 * แล้วหาอนุพันธ์ตรง ๆ (ไม่ต้องใช้ finite difference) จึงคมและไม่มีตะเข็บ
 */
export function waterNormalTexture() {
  const S = 256;
  const r = rng(51);
  const waves = Array.from({ length: 22 }, () => {
    const kx = Math.round((r() - 0.5) * 18);
    const ky = Math.round((r() - 0.5) * 18) || 1;
    return { kx, ky, a: 1 / Math.hypot(kx, ky), p: r() * Math.PI * 2 };
  });
  const { c, g } = canvas(S, S);
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let dx = 0;
      let dy = 0;
      for (const w of waves) {
        const ph = (2 * Math.PI * (w.kx * x + w.ky * y)) / S + w.p;
        const d = w.a * Math.cos(ph) * 2 * Math.PI;
        dx += d * w.kx;
        dy += d * w.ky;
      }
      const nx = -dx * 0.06;
      const ny = -dy * 0.06;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * S + x) * 4;
      img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** แสงฟุ้งกลม ใช้กับพระจันทร์ เปลวเทียนไกล ๆ และหิ่งห้อย */
export function glowTexture(inner: string, mid: string) {
  const { c, g } = canvas(128, 128);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.25, mid);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** หน้าพระจันทร์: สว่างนวลมีรอยทะเลจันทร์จาง ๆ */
export function moonTexture() {
  const S = 256;
  const r = rng(71);
  const { c, g } = canvas(S, S);
  const grd = g.createRadialGradient(S * 0.45, S * 0.42, 0, S / 2, S / 2, S / 2);
  grd.addColorStop(0, "#fffbea");
  grd.addColorStop(0.85, "#f3e9c6");
  grd.addColorStop(1, "#e3d3a3");
  g.fillStyle = grd;
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.clip();
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(170,150,110,${0.08 + r() * 0.12})`;
    g.beginPath();
    g.ellipse(r() * S, r() * S, 10 + r() * 34, 8 + r() * 26, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** จุดบอกตำแหน่งที่ต้องจับ: วงแหวนทึบ + จุดกลาง มีขอบเข้ม ให้เห็นชัดทั้งบนใบตองสีอ่อนและบนน้ำมืด */
export function hintTexture() {
  const { c, g } = canvas(128, 128);
  const glow = g.createRadialGradient(64, 64, 20, 64, 64, 64);
  glow.addColorStop(0, "rgba(255,190,80,0.55)");
  glow.addColorStop(1, "rgba(255,190,80,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  g.lineWidth = 7;
  g.strokeStyle = "rgba(40,20,0,0.55)";
  g.beginPath();
  g.arc(64, 64, 38, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 5;
  g.strokeStyle = "#ffc24a";
  g.stroke();
  g.fillStyle = "rgba(40,20,0,0.55)";
  g.beginPath();
  g.arc(64, 64, 17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#fff4d6";
  g.beginPath();
  g.arc(64, 64, 14, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * กลีบบัว: โคนขาวนวล ไล่เป็นชมพูเข้มที่ปลาย มีเส้นใบละเอียดวิ่งตามยาวกลีบ
 * (uv แนวตั้งของแถบ = ความยาวกลีบ เพราะกลีบที่พับแล้วปลายแหลมอยู่บน)
 */
export function lotusPetalTextures(aniso: number) {
  const W = 512;
  const H = 1024;
  const r = rng(83);
  const paint = (base: string, tip: string, veinAlpha: number) => {
    const { c, g } = canvas(W, H);
    const grd = g.createLinearGradient(0, H, 0, 0);
    grd.addColorStop(0, base);
    grd.addColorStop(0.45, "#f8d6e2");
    grd.addColorStop(1, tip);
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = r() * W;
      g.strokeStyle = `rgba(200,60,110,${veinAlpha * (0.4 + r() * 0.6)})`;
      g.lineWidth = 0.8 + r() * 1.4;
      g.beginPath();
      g.moveTo(x, H);
      g.bezierCurveTo(x + (r() - 0.5) * 30, H * 0.6, x + (r() - 0.5) * 40, H * 0.3, W / 2 + (x - W / 2) * 0.5, 0);
      g.stroke();
    }
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.08})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
    }
    return c;
  };
  const front = paint("#fff8f4", "#d94a86", 0.16);
  const back = paint("#fbefe9", "#e98ab0", 0.1);
  const { c: bump, g } = canvas(W, H);
  g.drawImage(front, 0, 0);
  g.globalCompositeOperation = "saturation";
  g.fillStyle = "#808080";
  g.fillRect(0, 0, W, H);
  return { front: colorTex(front, aniso), back: colorTex(back, aniso), bump: dataTex(bump, aniso) };
}

/** เนื้อขนมปังอบ: สีทองอมน้ำตาล มีรูพรุนเล็ก ๆ และคราบเกรียมเป็นดวง */
function breadCanvas(W: number, H: number, seed: number, crust: number) {
  const r = rng(seed);
  const { c, g } = canvas(W, H);
  const grd = g.createLinearGradient(0, 0, W, H);
  grd.addColorStop(0, crust > 0.5 ? "#b8722c" : "#e8b866");
  grd.addColorStop(0.5, crust > 0.5 ? "#c98638" : "#efc77a");
  grd.addColorStop(1, crust > 0.5 ? "#a8642a" : "#deaa58");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) {
    const rad = 20 + r() * 80;
    const x = r() * W;
    const y = r() * H;
    const b = g.createRadialGradient(x, y, 0, x, y, rad);
    b.addColorStop(0, `rgba(120,60,15,${0.15 + crust * 0.25})`);
    b.addColorStop(1, "rgba(120,60,15,0)");
    g.fillStyle = b;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(90,45,10,${0.2 + r() * 0.3})` : `rgba(255,236,190,${0.15 + r() * 0.25})`;
    g.beginPath();
    g.ellipse(r() * W, r() * H, 0.8 + r() * 2.6, 0.6 + r() * 1.8, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

export function breadTextures(aniso: number) {
  const front = breadCanvas(512, 1024, 91, 0.7);
  const back = breadCanvas(512, 1024, 92, 0.2);
  return { front: colorTex(front, aniso), back: colorTex(back, aniso), bump: dataTex(back, aniso) };
}

export function breadTopTexture(aniso: number) {
  return colorTex(breadCanvas(1024, 1024, 93, 0.35), aniso);
}

export function breadSideTexture(aniso: number) {
  const t = colorTex(breadCanvas(1024, 256, 94, 0.85), aniso);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** ใบบัวรองกระทง: เขียวเข้ม มีเส้นใบแผ่รัศมีจากกลางใบ */
export function lotusPadTexture(aniso: number) {
  const S = 1024;
  const r = rng(97);
  const { c, g } = canvas(S, S);
  const cx = S / 2;
  const grd = g.createRadialGradient(cx, cx, 0, cx, cx, cx);
  grd.addColorStop(0, "#6f9a3a");
  grd.addColorStop(0.7, "#3f7426");
  grd.addColorStop(1, "#2c5a1b");
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + r() * 0.05;
    g.strokeStyle = "rgba(190,220,120,0.4)";
    g.lineWidth = 2 + r() * 2;
    g.beginPath();
    g.moveTo(cx, cx);
    g.quadraticCurveTo(cx + Math.cos(a + 0.08) * cx * 0.5, cx + Math.sin(a + 0.08) * cx * 0.5, cx + Math.cos(a) * cx, cx + Math.sin(a) * cx);
    g.stroke();
  }
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "20,50,10" : "200,230,150"},${r() * 0.12})`;
    g.fillRect(r() * S, r() * S, 2, 2);
  }
  return colorTex(c, aniso);
}
