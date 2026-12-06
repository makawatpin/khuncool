import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Confetti, LetterPop, Marker, Shockwave, Sparkles, Tilt, useBeat } from "../components/fx";
import { Background, Card, Chip, Footage, Laptop, Line, Logo, Phone, usePop } from "../components/ui";
import { makeReel, type ReelConfig } from "../Reel";
import { Cuts, Head } from "../scenes/scenes";
import { C, FONT, FONT_LATIN, SAFE } from "../theme";

/** Video 7: Santa's Sleigh (khuncool.com/media/english/santa-sleigh). */

const sec = (s: number) => Math.round(s * 30);

/** Seconds of picture + music before the first word. Keep in sync with "lead" in videos/santa-sleigh.json. */
export const LEAD = 0.8;

const XMAS = ["🎅", "🛷", "🎄"];

/** Christmas emoji hopping in one after another on the beat. */
const XmasRow: React.FC<{ y: number; at?: number; size?: number }> = ({ y, at = 0, size = 150 }) => {
  const f = useCurrentFrame() - at;
  const beat = useBeat();
  if (f < 0) return null;
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 60 }}>
      {XMAS.map((e, i) => {
        const p = interpolate(f, [i * 5, i * 5 + 9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => 1 - (1 - t) ** 3 });
        return (
          <div key={e} style={{ fontSize: size, lineHeight: 1, transform: `translateY(${(1 - p) * 120 - Math.abs(Math.sin((f + i * 9) / 6)) * 14}px) scale(${p * (1 + beat * 0.06)})`, opacity: p, filter: "drop-shadow(0 14px 14px rgba(10,12,40,0.3))" }}>
            {e}
          </div>
        );
      })}
    </div>
  );
};

// ── 1. Hook: a flat word list (moving at frame 0; the voice starts at LEAD) ──
const WORDS: [string, string][] = [["teddy bear", "ตุ๊กตาหมี"], ["reindeer", "กวางเรนเดียร์"], ["scarf", "ผ้าพันคอ"], ["cookie", "คุกกี้"], ["bell", "กระดิ่ง"], ["robot", "หุ่นยนต์"]];
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const copied = Math.floor(f / 8);
  return (
    <AbsoluteFill>
      <Background tint="linear-gradient(150deg, #8e93a6, #666c80)" />
      <Head top={290}>
        <Line size={84}>กิจกรรมคริสต์มาส 🎄</Line>
        <Line delay={8} size={92}>ฝึกคำศัพท์ให้<Marker delay={14}>สนุก</Marker>?</Line>
      </Head>
      <Tilt delay={2} style={{ position: "absolute", top: 700, left: 100 }} float={0.6}>
        <div style={{ width: 800, padding: "30px 40px", borderRadius: 26, background: "#f4f5f8", boxShadow: "0 30px 60px rgba(10,12,40,0.35)", fontFamily: FONT, color: C.inkSoft }}>
          <div style={{ fontWeight: 700, fontSize: 42, color: C.ink, marginBottom: 12 }}>📝 คัดคำศัพท์ 10 รอบ</div>
          {WORDS.map(([en, th], i) => (
            <div key={en} style={{ display: "flex", gap: 20, fontSize: 44, padding: "14px 10px", borderTop: "2px solid #dfe2ea", background: i === copied % WORDS.length ? "#e6e8ef" : "transparent" }}>
              <span style={{ width: 300, fontFamily: FONT_LATIN, fontWeight: 600 }}>{en}</span>
              <span style={{ flex: 1 }}>{th}</span>
              {i === copied % WORDS.length ? <span>✍️</span> : null}
            </div>
          ))}
        </div>
      </Tilt>
      {[0, 1, 2].map((i) => {
        const t = ((f + i * 14) % 42) / 42;
        return <div key={i} style={{ position: "absolute", left: 800 + i * 40, top: 1180 - t * 160, fontFamily: FONT_LATIN, fontWeight: 700, fontSize: 60 + i * 14, color: "rgba(255,255,255,0.75)", opacity: Math.sin(t * Math.PI) }}>z</div>;
      })}
    </AbsoluteFill>
  );
};

// ── 2. Reveal ────────────────────────────────────────────────────────────
const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const beat = useBeat();
  const title = usePop(0, 7, 220);
  return (
    <AbsoluteFill>
      <Background />
      <div
        style={{
          position: "absolute", left: 540 - 600, top: 560 - 600, width: 1200, height: 1200, borderRadius: "50%",
          background: "repeating-conic-gradient(rgba(255,255,255,0.13) 0deg 10deg, transparent 10deg 20deg)",
          transform: `rotate(${f * 0.8}deg) scale(${title})`, maskImage: "radial-gradient(circle, black 30%, transparent 70%)",
        }}
      />
      <Shockwave at={1} x={540} y={520} />
      <div style={{ position: "absolute", top: SAFE.top + 40, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ transform: `scale(${title * (1 + beat * 0.04)}) rotate(${(1 - title) * -12}deg)` }}>
          <LetterPop text="Santa's Sleigh" delay={0} size={150} stagger={1.6} />
        </div>
        <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 16 }}>
          <Logo size={78} style={{ transform: `scale(${usePop(8)})` }} />
          <LetterPop text="khuncool.com" delay={8} size={76} stagger={1.3} />
        </div>
        <div style={{ marginTop: 34 }}>
          <Chip delay={sec(1.3)} size={54} bg={C.sun}>🎁 ช่วยซานต้าส่งของขวัญ</Chip>
        </div>
      </div>
      <XmasRow y={1080} at={6} />
      <Confetti at={4} x={540} y={560} count={80} seed="ss-rev" power={42} />
    </AbsoluteFill>
  );
};

// ── 3. Menu ──────────────────────────────────────────────────────────────
const Menu: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <Head>
      <Line size={72} weight={600}>เลือกชุดคำศัพท์ 🧸</Line>
      <Line delay={sec(0.7)} size={88}><Marker delay={sec(0.9)}>3 ชุด</Marker> ให้เลือก</Line>
    </Head>
    <Tilt from="bottom" style={{ position: "absolute", top: 560, left: 40 }}>
      <Card w={1000} h={820}>
        <Footage name="ss-d" start={0.0} rate={0.6} zoom={[1.0, 1.08]} focus={[50, 50]} zoomFrames={120} />
      </Card>
    </Tilt>
    <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10, display: "flex", gap: 14, flexWrap: "wrap", maxWidth: 860 }}>
      <Chip delay={sec(1.3)} size={44}>🧸 ของเล่น</Chip>
      <Chip delay={sec(1.8)} size={44}>🎄 คริสต์มาส</Chip>
      <Chip delay={sec(2.3)} size={44}>🧣 ฤดูหนาว</Chip>
    </div>
  </AbsoluteFill>
);

// ── 4. Listen and pick (phone, with the child's wish) ────────────────────
const Listen: React.FC = () => {
  const bubble = usePop(sec(0.5), 8, 200);
  return (
    <AbsoluteFill>
      <Background />
      <Head>
        <Line size={68} weight={600}>เด็กในบ้านบอกว่า 🏠</Line>
        <Line delay={sec(0.6)} size={80}>ฟัง แล้ว<Marker delay={sec(0.8)}>เลือกของขวัญ</Marker></Line>
      </Head>
      <Tilt from="left" style={{ position: "absolute", top: 540, left: 50 }} float={1.2}>
        <Phone width={420}>
          <Footage name="ss-m" start={2.3} />
        </Phone>
      </Tilt>
      <div style={{ position: "absolute", top: 700, left: 540, width: 400, transform: `scale(${bubble})`, transformOrigin: "left center", opacity: Math.min(1, bubble * 2) }}>
        <div style={{ padding: "26px 30px", borderRadius: 34, background: C.white, boxShadow: "0 24px 48px rgba(10,12,40,0.35)", fontFamily: FONT_LATIN, fontWeight: 700, fontSize: 64, color: C.ink, lineHeight: 1.2 }}>
          I want a <span style={{ color: C.pink }}>ball</span> ⚽
        </div>
        <div style={{ marginTop: 22, fontFamily: FONT, fontWeight: 600, fontSize: 40, color: C.white, textShadow: "0 6px 20px rgba(20,20,70,0.4)" }}>🔊 มีเสียงอ่านให้ฟัง</div>
      </div>
      <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10 }}>
        <Chip delay={sec(1.8)} size={46} bg={C.sun}>🙈 เลือกผิด ลองใหม่ได้</Chip>
      </div>
    </AbsoluteFill>
  );
};

// ── 5. The gift goes down the chimney ────────────────────────────────────
const Gift: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Background />
      <Head>
        <Line size={72} weight={600}>เลือกถูก! 🎁</Line>
        <Line delay={sec(0.7)} size={88}>โยนลง<Marker delay={sec(0.9)}>ปล่องไฟ</Marker></Line>
      </Head>
      <Tilt from="bottom" style={{ position: "absolute", top: 560, left: 40 }}>
        <Card w={1000} h={820}>
          <Cuts
            total={durationInFrames}
            shots={[
              { at: 0, el: <Footage name="ss-d" start={15.2} position="58% 50%" /> },
              { at: 2.3, el: <Footage name="ss-d" start={30.8} position="58% 50%" /> },
            ]}
          />
        </Card>
      </Tilt>
      <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10 }}>
        <Chip delay={sec(1.8)} size={46} bg={C.sun}>🙏 Thank you, Santa!</Chip>
      </div>
      <Confetti at={sec(1.6)} x={540} y={900} count={50} seed="ss-gift" power={34} />
    </AbsoluteFill>
  );
};

// ── 6. Stars and the word summary ────────────────────────────────────────
const Stars: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <Head>
      <Line size={72} weight={600}>จบรอบ 🎉</Line>
      <Line delay={sec(0.7)} size={88}>ได้<Marker delay={sec(0.9)}>ดาวสะสม</Marker> ⭐</Line>
    </Head>
    <Tilt from="bottom" style={{ position: "absolute", top: 560, left: 40 }}>
      <Card w={1000} h={820}>
        <Footage name="ss-d" start={40.4} rate={0.8} zoom={[1.1, 1.2]} focus={[50, 50]} zoomFrames={120} position="50% 50%" />
      </Card>
    </Tilt>
    <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10 }}>
      <Chip delay={sec(2.0)} size={46} bg={C.sun}>🔊 กดฟังเสียงอ่านทุกคำ</Chip>
    </div>
    <Confetti at={8} x={540} y={900} count={70} seed="ss-stars" power={42} />
    <Sparkles x={120} y={560} w={840} h={820} at={10} seed="ss-stars" count={10} />
  </AbsoluteFill>
);

// ── 7. Screens ───────────────────────────────────────────────────────────
const Screens: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <Head>
      <Line size={84}>เล่นบน<Marker delay={6}>จอใหญ่</Marker> 📽️</Line>
      <Line delay={sec(1.4)} size={84}>หรือ<Marker delay={sec(1.6)}>มือถือ</Marker> 📱</Line>
    </Head>
    <Tilt delay={2} from="left" style={{ position: "absolute", top: 640, left: 30 }}>
      <Laptop width={830}>
        <Footage name="ss-d" start={15.2} />
      </Laptop>
    </Tilt>
    <Tilt delay={sec(1.4)} from="right" style={{ position: "absolute", top: 760, left: 600 }} float={1.6}>
      <Phone width={310}>
        <Footage name="ss-m" start={8.0} />
      </Phone>
    </Tilt>
    <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10 }}>
      <Chip delay={sec(2.4)} size={46} bg={C.sun}>🎒 เหมาะกับ ป.1–ป.5</Chip>
    </div>
  </AbsoluteFill>
);

// ── 8. Call to action ────────────────────────────────────────────────────
const SearchBox: React.FC<{ query: string; at: number }> = ({ query, at }) => {
  const f = useCurrentFrame();
  const g = [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(query)].map((s) => s.segment);
  const shown = g.slice(0, Math.max(0, Math.floor((f - at) / 2.2))).join("");
  const p = usePop(at - 6, 12, 180);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, width: 840, padding: "22px 34px", borderRadius: 999, background: C.white, boxShadow: "0 20px 44px rgba(10,12,40,0.35)", fontFamily: FONT, fontWeight: 600, fontSize: 54, color: C.ink, transform: `scale(${p})` }}>
      <span>🔍</span>
      <span>{shown}</span>
      <span style={{ width: 4, height: 60, background: C.primary, opacity: Math.floor(f / 8) % 2 ? 0 : 1 }} />
    </div>
  );
};

const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const beat = useBeat();
  const logo = usePop(0, 7, 200);
  const btn = usePop(sec(3.0), 7, 220);
  return (
    <AbsoluteFill>
      <Background />
      <Shockwave at={1} x={540} y={330} />
      <div style={{ position: "absolute", top: SAFE.top + 30, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <Logo size={150} style={{ transform: `scale(${logo * (1 + beat * 0.06)})` }} />
          <div style={{ fontFamily: FONT_LATIN, fontWeight: 700, fontSize: 100, color: C.white, textShadow: "0 10px 34px rgba(20,20,70,0.4)", transform: `scale(${logo})` }}>Santa's Sleigh</div>
        </div>
        <Chip delay={sec(0.5)} size={50} bg={C.sun} style={{ marginTop: 30 }}>✨ ใช้ฟรี ไม่ต้องสมัคร</Chip>
        <div style={{ marginTop: 60 }}>
          <SearchBox query="เกมคริสต์มาส คุณคูล" at={sec(1.1)} />
        </div>
        <div style={{ marginTop: 34 }}>
          <LetterPop text="khuncool.com/media/english/santa-sleigh" delay={sec(2.2)} size={36} stagger={0.7} />
        </div>
        <div
          style={{
            marginTop: 60, padding: "24px 64px", borderRadius: 999, background: C.pink, color: C.white, fontFamily: FONT, fontWeight: 700, fontSize: 60,
            boxShadow: `0 20px 40px rgba(10,12,40,0.4), 0 0 0 ${beat * 18}px rgba(255,107,154,${0.35 * beat})`,
            transform: `scale(${btn * (f > sec(3.4) ? 1 + beat * 0.08 : 1)})`, opacity: Math.min(1, btn * 2),
          }}
        >
          ➕ กดติดตาม
        </div>
      </div>
      <XmasRow y={1340} at={sec(0.3)} size={130} />
      <Confetti at={sec(2.2)} x={540} y={860} count={70} seed="ss-cta" power={40} />
    </AbsoluteFill>
  );
};

export const SANTA_SLEIGH: ReelConfig = {
  id: "santa-sleigh",
  lead: LEAD,
  scenes: [
    { id: "hook", component: Hook, minSeconds: 3.6, punch: 0, sfx: [{ at: 0.15, sfx: "pop", volume: 0.4 }, { at: 0.55, sfx: "pop", volume: 0.4 }] },
    { id: "reveal", component: Reveal, minSeconds: 4.4, sfx: [{ at: 0, sfx: "boom", volume: 0.8 }, { at: 1.3, sfx: "sparkle", volume: 0.5 }] },
    { id: "menu", component: Menu, minSeconds: 4.4, sfx: [{ at: 1.3, sfx: "pop", volume: 0.45 }, { at: 1.8, sfx: "pop", volume: 0.45 }, { at: 2.3, sfx: "pop", volume: 0.45 }] },
    { id: "listen", component: Listen, minSeconds: 4.4, sfx: [{ at: 0.5, sfx: "pop", volume: 0.5 }, { at: 1.8, sfx: "pop", volume: 0.4 }] },
    { id: "gift", component: Gift, minSeconds: 4.4, sfx: [{ at: 1.6, sfx: "sparkle", volume: 0.5 }, { at: 1.8, sfx: "pop", volume: 0.5 }] },
    { id: "stars", component: Stars, minSeconds: 4.2, sfx: [{ at: 0.25, sfx: "sparkle", volume: 0.6 }, { at: 2.0, sfx: "pop", volume: 0.45 }] },
    { id: "screens", component: Screens, minSeconds: 4.0, sfx: [{ at: 1.6, sfx: "pop", volume: 0.5 }, { at: 2.4, sfx: "pop", volume: 0.4 }] },
    { id: "cta", component: Cta, minSeconds: 5.8, sfx: [{ at: 0, sfx: "boom", volume: 0.8 }, { at: 2.2, sfx: "sparkle", volume: 0.5 }, { at: 3.0, sfx: "pop", volume: 0.6 }] },
  ],
  transitions: ["flash", "flash", "wipe", "circle", "wipe", "circle", "wipe", "flash"],
};

export const SantaSleigh = makeReel(SANTA_SLEIGH);
