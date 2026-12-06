"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FLOWER_GOAL, INCENSE_COUNT, type FlowerKind, type KrathongScene, type Phase, type SceneStats, type StyleId } from "./three/krathongScene";
import { STYLES, STYLE_LIST } from "./three/styles";

const STEPS = [
  { n: "01", t: "เลือกแบบกระทง", s: "4 แบบ" },
  { n: "02", t: "พับและกลัดกลีบ", s: "ใบตอง" },
  { n: "03", t: "ประดับดอกไม้", s: "ดาวเรือง กุหลาบ บัว" },
  { n: "04", t: "ปักธูปเทียน", s: "จุดเทียน" },
  { n: "05", t: "อธิษฐาน", s: "ขอขมาแม่น้ำ" },
  { n: "06", t: "ลอยกระทง", s: "ใต้พระจันทร์" },
];

/** ขั้นที่กำลังทำ (index ใน STEPS) ของแต่ละ phase */
const STEP_OF: Record<Phase, number> = {
  choose: 0,
  foldFirst: 1, foldSecond: 1, flip: 1, place: 1, pinning: 1, done: 1,
  flowers: 2, flowersDone: 2,
  candle: 3, incense: 3, light: 3, lighting: 3,
  wish: 4, wishing: 4,
  float: 5, floating: 5, floated: 5,
};

const COPY: Record<Phase, { k: string; t: string; s: string }> = {
  choose: { k: "เลือกแบบกระทง", t: "อยากทำกระทงแบบไหน", s: "แตะแบบที่ชอบ ลากบนจอเพื่อหมุนดูรอบด้าน แล้วกด เริ่มทำแบบนี้" },
  foldFirst: { k: "พับมุมที่ 1", t: "ลากมุมซ้ายบนลงมาหาแนวกลางใบ", s: "จับวงแหวนสีทอง แล้วลากเฉียงลงไปทางขวา ใบตองจะพับตามนิ้ว" },
  foldSecond: { k: "พับมุมที่ 2", t: "ลากมุมขวาบนลงมาให้ชนกัน", s: "สองมุมชนกันพอดีที่แนวกลาง จะได้ปลายกลีบแหลม" },
  flip: { k: "พลิกกลีบ", t: "พลิกด้านมันขึ้น", s: "ด้านหน้าใบตองมันวาว ใช้เป็นด้านนอกของกลีบ" },
  place: { k: "กลัดกลีบ", t: "แตะขอบหยวกเพื่อกลัดกลีบ", s: "วางตรงจุดเรืองแสงเพื่อให้กลีบห่างเท่ากัน · ใช้ปุ่มลูกศรเลื่อน กด Enter เพื่อกลัด" },
  pinning: { k: "กลัดกลีบ", t: "กดเข็มหมุดลงเนื้อหยวก", s: "เข็มทะลุกลีบเข้าไปยึดกับฐาน" },
  done: { k: "เสร็จขั้นที่ 2", t: "กลีบครบรอบแล้ว", s: "ต่อไปเราจะประดับดอกไม้บนหน้าหยวก" },
  flowers: { k: "ประดับดอกไม้", t: `แตะหน้าหยวกเพื่อวางดอกไม้ ${FLOWER_GOAL} ดอก`, s: "เลือกชนิดดอกทางขวา วางรอบวงจุดเรืองแสง เว้นตรงกลางไว้ปักเทียน" },
  flowersDone: { k: "เสร็จขั้นที่ 3", t: "ดอกไม้ครบแล้ว", s: "จะวางเพิ่มอีกก็ได้ หรือไปขั้นปักธูปเทียน" },
  candle: { k: "ปักเทียน", t: "แตะกลางกระทงเพื่อปักเทียน", s: "เทียนอยู่ตรงกลาง เป็นจุดที่สูงและสว่างที่สุดของกระทง" },
  incense: { k: "ปักธูป", t: `ปักธูป ${INCENSE_COUNT} ดอกด้านหลังเทียน`, s: "แตะหน้าหยวกทีละครั้ง ธูปจะเรียงอยู่หลังเทียน" },
  light: { k: "จุดเทียน", t: "แตะเพื่อจุดเทียนและธูป", s: "ไฟจากไม้ขีดจะจุดไส้เทียน แล้วต่อไปที่ธูปทีละดอก" },
  lighting: { k: "จุดเทียน", t: "เปลวเทียนกำลังติด…", s: "ควันธูปค่อย ๆ ลอยขึ้น" },
  wish: { k: "อธิษฐาน", t: "ตั้งจิตอธิษฐานก่อนลอย", s: "เลือกหรือพิมพ์คำอธิษฐาน แล้วกด อธิษฐาน" },
  wishing: { k: "อธิษฐาน", t: "ขอขมาพระแม่คงคา", s: "ขอบคุณแม่น้ำที่ให้น้ำใช้ และขออภัยที่ทำให้น้ำสกปรก" },
  float: { k: "ลอยกระทง", t: "ปัดขึ้นเพื่อลอยกระทง", s: "ลากนิ้วขึ้นบนจอ (หรือแตะ / กด Enter) กระทงจะออกจากฝั่ง" },
  floating: { k: "ลอยกระทง", t: "กระทงกำลังลอยออกไป", s: "คลื่นวงน้ำแผ่ออก กระทงไหลไปรวมกับกระทงใบอื่นใต้พระจันทร์" },
  floated: { k: "เสร็จครบทุกขั้น", t: "ลอยกระทงเรียบร้อย", s: "ใบตอง หยวก และดอกไม้ทั้งหมดย่อยสลายได้ในน้ำ ไม่ทิ้งขยะให้แม่น้ำ" },
};

const FLOWERS: { kind: FlowerKind; label: string; dot: string }[] = [
  { kind: "marigold", label: "ดาวเรือง", dot: "#f59a1b" },
  { kind: "rose", label: "กุหลาบ", dot: "#c8162c" },
  { kind: "lotus", label: "ดอกบัว", dot: "#ee8fb5" },
];

const WISHES = ["ขอขมาพระแม่คงคา", "ขอให้ครอบครัวมีความสุข", "ขอให้เรียนเก่ง สอบผ่าน", "ขอให้สุขภาพแข็งแรง"];

/** ข้อความขั้นที่ 2 ที่ต่างไปตามแบบกระทง */
function copyFor(phase: Phase, style: StyleId) {
  const base = COPY[phase];
  const st = STYLES[style];
  if (style === "bread") {
    if (phase === "flip") return { k: "หยิบกลีบขนมปัง", t: "กลีบขนมปังกดพิมพ์ไว้แล้ว", s: "ไม่ต้องพับ กลีบลอยไปรอที่ขอบฐานเอง" };
    if (phase === "place") return { k: "แปะกลีบ", t: "แตะขอบฐานเพื่อแปะกลีบขนมปัง", s: "วางตรงจุดเรืองแสงให้ห่างเท่ากัน · ลูกศรเลื่อน กด Enter เพื่อแปะ" };
    if (phase === "pinning") return { k: "แปะกลีบ", t: "กดกลีบให้ติดฐาน", s: "ขนมปังติดกันเองไม่ต้องใช้เข็มหมุด ปลากินได้ทั้งใบ" };
  }
  if (style === "lotus" && (phase === "foldFirst" || phase === "foldSecond")) return { ...base, k: phase === "foldFirst" ? "พับกลีบบัว 1" : "พับกลีบบัว 2" };
  if (style === "layered" && phase === "place") return { ...base, s: "ชั้นนอกก่อน แล้วชั้นในจะสลับฟันปลาให้เอง · วางตรงจุดเรืองแสง" };
  if (phase === "done") return { ...base, t: `${st.name}ครบแล้ว`, s: "ต่อไปประดับดอกไม้บนหน้าฐาน" };
  return base;
}

const EMPTY: SceneStats = { style: "classic", petalTotal: 10, petals: 0, symmetry: 100, flowers: 0, kinds: 0, candle: false, incense: 0 };

export default function KrathongStudio() {
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<KrathongScene | null>(null);
  const [phase, setPhase] = useState<Phase>("foldFirst");
  const [stats, setStats] = useState<SceneStats>(EMPTY);
  const [fold, setFold] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [isFull, setIsFull] = useState(false);
  const [flower, setFlower] = useState<FlowerKind>("marigold");
  const [wish, setWish] = useState(WISHES[0]);
  const [styleId, setStyleId] = useState<StyleId>("classic");

  const pickStyle = (id: StyleId) => {
    setStyleId(id);
    sceneRef.current?.setStyle(id);
  };

  useEffect(() => {
    let cancelled = false;
    let scene: KrathongScene | null = null;
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("./three/krathongScene").then(({ createKrathongScene }) => {
      if (cancelled) return;
      scene = createKrathongScene(host, {
        reducedMotion: reduced,
        events: {
          onPhase: (p) => {
            setPhase(p);
            if (p === "foldFirst" || p === "foldSecond") setFold(0);
          },
          onStats: setStats,
          onFold: setFold,
          onFailure: () => setFailed(true),
        },
      });
      sceneRef.current = scene;
      if (scene) requestAnimationFrame(() => setReady(true));
    }).catch(() => setFailed(true));
    return () => {
      cancelled = true;
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onFs = () => setIsFull(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn((v) => {
      sceneRef.current?.setSound(!v);
      return !v;
    });
  }, []);

  const toggleFull = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  }, []);

  const pickFlower = (k: FlowerKind) => {
    setFlower(k);
    sceneRef.current?.setFlower(k);
  };

  const onKey = (e: React.KeyboardEvent) => {
    // พิมพ์คำอธิษฐานอยู่: ปล่อยให้ช่องพิมพ์จัดการปุ่มเอง
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      sceneRef.current?.primaryAction();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      sceneRef.current?.nudge(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      sceneRef.current?.nudge(1);
    } else if (e.key === "1" || e.key === "2" || e.key === "3") {
      pickFlower(FLOWERS[Number(e.key) - 1].kind);
    }
  };

  const copy = copyFor(phase, styleId);
  const step = STEP_OF[phase];
  const folding = phase === "foldFirst" || phase === "foldSecond";
  const foldBar = phase === "foldFirst" ? fold * 0.5 : phase === "foldSecond" ? 0.5 + fold * 0.5 : 1;
  const finishedSteps = phase === "floated" ? 6 : phase === "done" || phase === "flowersDone" ? step + 1 : step;
  const choosing = phase === "choose";
  const showFlowers = phase === "flowers" || phase === "flowersDone";

  const readouts: { k: string; v: React.ReactNode; tone?: string }[] =
    step === 0
      ? [
          { k: "แบบ", v: <span className="text-[16px] sm:text-[20px]">{STYLES[styleId].name}</span> },
          { k: "กลีบ", v: stats.petalTotal },
          { k: "ย่อยสลายได้", v: "100%", tone: "text-[#b9e08a]" },
        ]
      : step === 1
      ? [
          { k: "กลีบ", v: <>{stats.petals}<span className="text-[#f3ecd8]/40">/{stats.petalTotal}</span></> },
          { k: "ความสมมาตร", v: stats.petals < 2 ? "—" : `${stats.symmetry}%` },
          { k: "ย่อยสลายได้", v: "100%", tone: "text-[#b9e08a]" },
        ]
      : step === 2
        ? [
            { k: "ดอกไม้", v: <>{stats.flowers}<span className="text-[#f3ecd8]/40">/{FLOWER_GOAL}</span></> },
            { k: "ชนิดดอก", v: `${stats.kinds}/3` },
            { k: "ย่อยสลายได้", v: "100%", tone: "text-[#b9e08a]" },
          ]
        : step === 3
          ? [
              { k: "เทียน", v: stats.candle ? "1/1" : "0/1" },
              { k: "ธูป", v: <>{stats.incense}<span className="text-[#f3ecd8]/40">/{INCENSE_COUNT}</span></> },
              { k: "ย่อยสลายได้", v: "100%", tone: "text-[#b9e08a]" },
            ]
          : [
              { k: "กลีบ", v: stats.petals },
              { k: "ดอกไม้", v: stats.flowers },
              { k: "ย่อยสลายได้", v: "100%", tone: "text-[#b9e08a]" },
            ];

  return (
    <div className="krathong-studio">
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={onKey}
        aria-label="ฉากประดิษฐ์กระทง 3 มิติ ทำตามคำแนะนำมุมล่างซ้าย ใช้ปุ่ม Enter และลูกศรแทนการแตะได้"
        className={`relative w-full overflow-hidden bg-[#050a1c] text-[#f3ecd8] outline-none focus-visible:ring-4 focus-visible:ring-[#f3c96b]/60 ${isFull ? "h-screen" : "aspect-[3/4] rounded-[20px] sm:aspect-[4/3] lg:aspect-[16/9]"}`}
      >
        <div ref={hostRef} className={`absolute inset-0 transition-opacity duration-[1400ms] ${ready ? "opacity-100" : "opacity-0"}`} />

        {/* หัวเรื่องแบบป้ายนิทรรศการ */}
        <div className="pointer-events-none absolute left-4 top-4 max-w-[60%] sm:left-7 sm:top-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#f3ecd8]/55 sm:text-[11px]">Material Study · No. 02 · ขั้น {STEPS[step].n}</div>
          <div className="mt-1 text-[26px] font-bold leading-none tracking-tight sm:text-[38px] lg:text-[46px]">
            กระทงใบตอง<span className="text-[#f3c96b]">.</span>
          </div>
          <p className="mt-2 hidden max-w-[34ch] text-[12.5px] leading-[1.6] text-[#f3ecd8]/70 sm:block">
            ใบตองพับเป็นกลีบ กลัดรอบหยวกกล้วย ทุกชิ้นย่อยสลายได้ในแม่น้ำ
          </p>
        </div>

        {/* ค่าที่วัดได้สด */}
        <dl className="pointer-events-none absolute right-4 top-4 m-0 grid gap-2 text-right font-mono sm:right-7 sm:top-6 sm:gap-3">
          {readouts.map((r, i) => (
            <div key={r.k} className={i === 2 ? "hidden sm:block" : undefined}>
              <dt className="text-[9.5px] uppercase tracking-[0.2em] text-[#f3ecd8]/50 sm:text-[10.5px]">{r.k}</dt>
              <dd className={`m-0 text-[20px] tabular-nums sm:text-[26px] ${r.tone ?? ""}`}>{r.v}</dd>
            </div>
          ))}
        </dl>

        {/* ถาดดอกไม้ */}
        {showFlowers && (
          <div className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col gap-2 sm:right-7" role="radiogroup" aria-label="เลือกชนิดดอกไม้">
            {FLOWERS.map((f, i) => (
              <button
                key={f.kind}
                type="button"
                role="radio"
                aria-checked={flower === f.kind}
                onClick={() => pickFlower(f.kind)}
                className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-[13px] font-semibold backdrop-blur-md transition sm:px-4 sm:text-[14px] ${flower === f.kind ? "border-[#f3c96b] bg-[#f3c96b]/20 text-[#fff6dc]" : "border-white/15 bg-[#0a1230]/60 text-[#f3ecd8]/80 hover:bg-[#0a1230]/90"}`}
              >
                <span className="h-3.5 w-3.5 rounded-full" style={{ background: f.dot, boxShadow: `0 0 10px ${f.dot}` }} />
                {f.label}
                <span className="hidden font-mono text-[10px] text-[#f3ecd8]/40 sm:inline">{i + 1}</span>
              </button>
            ))}
          </div>
        )}

        {/* คำแนะนำขั้นตอน */}
        <div className={`pointer-events-none absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-7 sm:right-auto ${choosing ? "sm:max-w-[520px]" : "sm:max-w-[440px]"}`}>
          <div className="rounded-2xl border border-white/10 bg-[#0a1230]/70 px-4 py-3 backdrop-blur-md sm:px-5 sm:py-4">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#f3c96b] sm:text-[11px]">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#f3c96b]" />
              {copy.k}
            </div>
            <div className="mt-1 text-[16px] font-semibold leading-snug sm:text-[19px]">{copy.t}</div>
            <div className="mt-1 text-[12px] leading-[1.55] text-[#f3ecd8]/70 sm:text-[13px]">{copy.s}</div>
            {folding && (
              <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#f3c96b] transition-[width] duration-100" style={{ width: `${foldBar * 100}%` }} />
              </div>
            )}

            {choosing && (
              <div className="pointer-events-auto mt-3">
                <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="แบบกระทง">
                  {STYLE_LIST.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      role="radio"
                      aria-checked={styleId === st.id}
                      onClick={() => pickStyle(st.id)}
                      className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left text-[#f3ecd8] transition ${styleId === st.id ? "border-[#f3c96b] bg-[#f3c96b]/15" : "border-white/10 bg-transparent hover:bg-white/5"}`}
                    >
                      <div className="flex items-center gap-1.5 text-[13px] font-semibold">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: st.swatch, boxShadow: `0 0 8px ${st.swatch}` }} />
                        {st.name}
                      </div>
                      <div className="mt-0.5 hidden text-[11px] leading-snug text-[#f3ecd8]/60 sm:block">{st.blurb}</div>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => sceneRef.current?.startBuild()}
                  className="mt-2.5 cursor-pointer rounded-full bg-[#f3c96b] px-5 py-2 text-[14px] font-bold text-[#1b1406] shadow-[0_0_30px_rgba(243,201,107,0.4)] transition hover:scale-[1.03]"
                >
                  เริ่มทำแบบนี้ →
                </button>
              </div>
            )}

            {phase === "wish" && (
              <form
                className="pointer-events-auto mt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  sceneRef.current?.makeWish();
                }}
              >
                <div className="flex flex-wrap gap-1.5">
                  {WISHES.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWish(w)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[12px] transition ${wish === w ? "border-[#f3c96b] bg-[#f3c96b]/20 text-[#fff6dc]" : "border-white/15 text-[#f3ecd8]/75 hover:bg-white/5"}`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    value={wish}
                    onChange={(e) => setWish(e.target.value.slice(0, 60))}
                    aria-label="คำอธิษฐาน"
                    placeholder="พิมพ์คำอธิษฐานของตัวเอง"
                    className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/30 px-3 py-2 text-[13px] text-[#f3ecd8] outline-none placeholder:text-[#f3ecd8]/35 focus:border-[#f3c96b]"
                  />
                  <button type="submit" className="cursor-pointer rounded-full bg-[#f3c96b] px-4 py-2 text-[13px] font-bold text-[#1b1406]">
                    อธิษฐาน
                  </button>
                </div>
              </form>
            )}

            {(phase === "wishing" || phase === "float" || phase === "floating" || phase === "floated") && wish.trim() && (
              <div className="mt-2 border-l-2 border-[#f3c96b]/60 pl-2.5 text-[13px] italic text-[#fff3d0]/90">“{wish.trim()}”</div>
            )}

            {(phase === "done" || phase === "flowersDone") && (
              <button
                type="button"
                onClick={() => sceneRef.current?.nextStep()}
                className="pointer-events-auto mt-3 cursor-pointer rounded-full bg-[#f3c96b] px-5 py-2 text-[14px] font-bold text-[#1b1406] shadow-[0_0_30px_rgba(243,201,107,0.4)] transition hover:scale-[1.03]"
              >
                ไปขั้นต่อไป: {phase === "done" ? "ประดับดอกไม้" : "ปักธูปเทียน"} →
              </button>
            )}
            {phase === "floated" && (
              <button
                type="button"
                onClick={() => sceneRef.current?.reset()}
                className="pointer-events-auto mt-3 cursor-pointer rounded-full bg-[#f3c96b] px-5 py-2 text-[14px] font-bold text-[#1b1406] shadow-[0_0_30px_rgba(243,201,107,0.4)] transition hover:scale-[1.03]"
              >
                ทำกระทงใบใหม่
              </button>
            )}
          </div>
        </div>

        {/* ปุ่มควบคุม */}
        <div className="absolute bottom-4 right-4 hidden flex-col items-end gap-2 sm:bottom-6 sm:right-7 sm:flex">
          <div className="flex gap-1.5 rounded-full border border-white/10 bg-[#0a1230]/40 p-1 backdrop-blur-md" role="group" aria-label="มุมกล้อง">
            <StageButton onClick={() => sceneRef.current?.orbit(Math.PI / 4)} label="หมุนกล้องไปทางซ้าย">⟲</StageButton>
            <StageButton onClick={() => sceneRef.current?.orbit(0, 0.35)} label="มองจากด้านบน">⤒</StageButton>
            <StageButton onClick={() => sceneRef.current?.resetView()} label="มุมกล้องเริ่มต้น">⌂</StageButton>
            <StageButton onClick={() => sceneRef.current?.zoom(0.85)} label="ซูมเข้า">＋</StageButton>
            <StageButton onClick={() => sceneRef.current?.zoom(1 / 0.85)} label="ซูมออก">－</StageButton>
            <StageButton onClick={() => sceneRef.current?.orbit(-Math.PI / 4)} label="หมุนกล้องไปทางขวา">⟳</StageButton>
          </div>
          <div className="flex gap-2">
          <StageButton onClick={toggleSound} label={soundOn ? "ปิดเสียง" : "เปิดเสียง"}>{soundOn ? "🔊" : "🔈"}</StageButton>
          <StageButton onClick={() => sceneRef.current?.reset()} label="เริ่มใหม่ทั้งหมด">↺</StageButton>
          <StageButton onClick={toggleFull} label={isFull ? "ออกจากเต็มจอ" : "เต็มจอ"}>{isFull ? "⤡" : "⤢"}</StageButton>
          </div>
        </div>

        {!ready && !failed && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#f3ecd8]/50">กำลังเตรียมใบตอง…</div>
          </div>
        )}
        {failed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <div>
              <div className="text-[18px] font-semibold">เครื่องนี้แสดงภาพ 3 มิติไม่ได้</div>
              <p className="mt-2 text-[13px] text-[#f3ecd8]/70">ลองเปิดด้วย Chrome หรือ Edge รุ่นล่าสุด และเปิดการเร่งกราฟิก (hardware acceleration)</p>
            </div>
          </div>
        )}
      </div>

      {/* ปุ่มบนมือถือ อยู่ใต้ฉากไม่บังภาพ */}
      <div className="mt-2 flex flex-wrap justify-end gap-2 sm:hidden">
        <button type="button" onClick={() => sceneRef.current?.orbit(Math.PI / 4)} aria-label="หมุนกล้องไปทางซ้าย" className="rounded-pill border border-border px-3 py-1.5 text-[12.5px] font-semibold">⟲</button>
        <button type="button" onClick={() => sceneRef.current?.resetView()} aria-label="มุมกล้องเริ่มต้น" className="rounded-pill border border-border px-3 py-1.5 text-[12.5px] font-semibold">⌂</button>
        <button type="button" onClick={() => sceneRef.current?.orbit(-Math.PI / 4)} aria-label="หมุนกล้องไปทางขวา" className="rounded-pill border border-border px-3 py-1.5 text-[12.5px] font-semibold">⟳</button>
        <button type="button" onClick={toggleSound} className="rounded-pill border border-border px-3 py-1.5 text-[12.5px] font-semibold">{soundOn ? "🔊 เสียง" : "🔈 เงียบ"}</button>
        <button type="button" onClick={() => sceneRef.current?.reset()} className="rounded-pill border border-border px-3 py-1.5 text-[12.5px] font-semibold">↺ เริ่มใหม่</button>
      </div>

      {/* ลำดับขั้นทั้งหมด */}
      <ol className="m-0 mt-4 grid list-none grid-cols-3 gap-2 p-0 md:grid-cols-6">
        {STEPS.map((st, i) => {
          const active = i === step && phase !== "floated";
          const finished = i < finishedSteps;
          return (
            <li
              key={st.n}
              aria-current={active ? "step" : undefined}
              className={`rounded-xl border px-3 py-2.5 ${active ? "border-[#1b2552] bg-[#0b1433] text-[#f3ecd8]" : "border-border bg-white text-ink-secondary"}`}
            >
              <div className={`font-mono text-[10.5px] tracking-[0.15em] ${active ? "text-[#f3c96b]" : "text-ink-faint"}`}>
                {st.n}
                {finished && !active && <span className="ml-1 text-success">✓</span>}
              </div>
              <div className="text-[13px] font-semibold leading-tight">{st.t}</div>
              <div className={`text-[11px] ${active ? "text-[#f3ecd8]/60" : "text-ink-faint"}`}>{i === 0 && !choosing ? STYLES[styleId].name : st.s}</div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StageButton({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/15 bg-[#0a1230]/60 text-[16px] text-[#f3ecd8] backdrop-blur-md transition hover:bg-[#0a1230]/90"
    >
      {children}
    </button>
  );
}
