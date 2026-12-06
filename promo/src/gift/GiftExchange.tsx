import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Confetti, LetterPop, Marker, Shockwave, Sparkles, Tilt, useBeat } from "../components/fx";
import { Background, Card, Chip, Footage, Laptop, Line, Logo, Phone, usePop } from "../components/ui";
import { makeReel, type ReelConfig } from "../Reel";
import { Cuts, Head } from "../scenes/scenes";
import { C, FONT, SAFE } from "../theme";

/** Video 6: gift exchange draw (khuncool.com/gift-exchange). */

const sec = (s: number) => Math.round(s * 30);

/** Seconds of picture + music before the first word. Keep in sync with "lead" in videos/gift-exchange.json. */
export const LEAD = 0.8;

const GIFTS = ["🎁", "🎀", "🎄"];

/** Gift emoji hopping in one after another on the beat. */
const GiftRow: React.FC<{ y: number; at?: number; size?: number }> = ({ y, at = 0, size = 150 }) => {
  const f = useCurrentFrame() - at;
  const beat = useBeat();
  if (f < 0) return null;
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 60 }}>
      {GIFTS.map((e, i) => {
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

// ── 1. Hook: paper slips, and one person draws their own name ───────────
// Already moving at frame 0; the voice starts at LEAD.
const SLIPS = ["ฝน", "บี", "มายด์", "แพรว", "ข้าวหอม", "ไอซ์"];
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const stamp = usePop(sec(LEAD + 2.1), 7, 240);
  return (
    <AbsoluteFill>
      <Background tint="linear-gradient(150deg, #8e93a6, #666c80)" />
      <Head top={290}>
        <Line size={84}>จับฉลากของขวัญ</Line>
        <Line delay={8} size={96}>แล้วได้<Marker delay={14} color={C.pink} textColor={C.white}>ชื่อตัวเอง</Marker>! 😅</Line>
      </Head>
      {/* little paper slips jostling in a pile */}
      {SLIPS.map((n, i) => {
        const x = 110 + (i % 3) * 290;
        const y = 700 + Math.floor(i / 3) * 150;
        return (
          <div
            key={n}
            style={{
              position: "absolute", left: x + Math.sin(f / 5 + i * 2) * 8, top: y + Math.cos(f / 6 + i) * 8, width: 250, padding: "20px 0", textAlign: "center",
              borderRadius: 12, background: "#f7f3e6", boxShadow: "0 14px 24px rgba(10,12,40,0.3)", fontFamily: FONT, fontWeight: 600, fontSize: 50, color: "#555a6b",
              transform: `rotate(${Math.sin(f / 7 + i * 1.7) * 6 + (i % 2 ? 4 : -4)}deg)`,
            }}
          >
            {n}
          </div>
        );
      })}
      {/* the draw: "ต้น" picks the slip "ต้น" */}
      <Tilt delay={sec(0.3)} from="bottom" style={{ position: "absolute", top: 1030, left: 150 }} float={0.8}>
        <div style={{ width: 780, padding: "26px 40px", borderRadius: 28, background: "#fff", boxShadow: "0 30px 60px rgba(10,12,40,0.38)", fontFamily: FONT, textAlign: "center" }}>
          <div style={{ fontSize: 44, fontWeight: 600, color: C.inkSoft }}>🎅 ต้น จับได้…</div>
          <div style={{ marginTop: 8, display: "inline-block", padding: "6px 60px", borderRadius: 16, background: "#f7f3e6", fontSize: 96, fontWeight: 700, color: C.ink }}>ต้น</div>
        </div>
      </Tilt>
      <div style={{ position: "absolute", top: 940, left: 560, transform: `scale(${stamp}) rotate(${-8 + (1 - stamp) * 25}deg)`, opacity: Math.min(1, stamp * 2) }}>
        <Chip size={54} bg={C.pink} color={C.white}>🙈 ชื่อตัวเอง!</Chip>
      </div>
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
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 130, color: C.white, lineHeight: 1.15, textShadow: "0 12px 40px rgba(20,20,70,0.45)", transform: `scale(${title * (1 + beat * 0.04)}) rotate(${(1 - title) * -12}deg)` }}>
          จับฉลากของขวัญ
        </div>
        <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 16 }}>
          <Logo size={78} style={{ transform: `scale(${usePop(8)})` }} />
          <LetterPop text="khuncool.com" delay={8} size={76} stagger={1.3} />
        </div>
        <div style={{ marginTop: 34 }}>
          <Chip delay={sec(1.3)} size={54} bg={C.sun}>✨ ไม่มีใครได้ชื่อตัวเอง</Chip>
        </div>
      </div>
      <GiftRow y={1080} at={6} />
      <Confetti at={4} x={540} y={560} count={80} seed="gx-rev" power={42} />
    </AbsoluteFill>
  );
};

// ── 3. Names ─────────────────────────────────────────────────────────────
const Names: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <Head>
      <Line size={80}>วางรายชื่อทั้งห้อง 📋</Line>
      <Line delay={sec(1.1)} size={80}>คนขาด <Marker delay={sec(1.3)}>แตะออก</Marker></Line>
    </Head>
    <Tilt delay={2} from="left" style={{ position: "absolute", top: 640, left: 30 }}>
      <Laptop width={760}>
        <Footage name="gx-d" start={0.5} />
      </Laptop>
    </Tilt>
    <Tilt from="right" style={{ position: "absolute", top: 540, left: 540 }} float={1.4}>
      <Phone width={410}>
        <Footage name="gx-m" start={0.6} />
      </Phone>
    </Tilt>
    <div style={{ position: "absolute", top: 1410, left: SAFE.left + 10 }}>
      <Chip delay={sec(2.6)} size={48} bg={C.sun}>🙋 ขาดเรียนก็ไม่ถูกจับ</Chip>
    </div>
  </AbsoluteFill>
);

// ── 4. Starter slot ──────────────────────────────────────────────────────
const Starter: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <Head>
      <Line size={68} weight={600}>กดเริ่มจับฉลาก 🎁</Line>
      <Line delay={sec(0.6)} size={88}><Marker delay={sec(0.8)}>สล็อต</Marker>สุ่มคนแรก 🎰</Line>
    </Head>
    <Tilt from="bottom" style={{ position: "absolute", top: 560, left: 40 }}>
      <Card w={1000} h={820}>
        <Footage name="gx-d" start={4.3} zoom={[1.35, 1.5]} focus={[50, 56]} zoomFrames={150} />
      </Card>
    </Tilt>
    <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10 }}>
      <Chip delay={sec(2.2)} size={48} bg={C.sun}>👀 ลุ้นกันทั้งห้อง</Chip>
    </div>
    <Sparkles x={120} y={560} w={840} h={820} at={sec(2.4)} seed="gx-slot" count={8} />
  </AbsoluteFill>
);

// ── 5. Open a box ────────────────────────────────────────────────────────
const Open: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <Head>
      <Line size={72} weight={600}>แตะกล่องของขวัญ 👆</Line>
      <Line delay={sec(0.7)} size={88}>ดูว่า<Marker delay={sec(0.9)}>ต้องให้ใคร</Marker></Line>
    </Head>
    <Tilt from="bottom" style={{ position: "absolute", top: 560, left: 40 }}>
      <Card w={1000} h={820}>
        <Footage name="gx-d" start={11.6} zoom={[1.05, 1.15]} focus={[50, 55]} zoomFrames={150} />
      </Card>
    </Tilt>
    <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10 }}>
      <Chip delay={sec(1.7)} size={48} bg={C.sun}>💥 กล่องระเบิดเผยชื่อ</Chip>
    </div>
    <Confetti at={sec(1.5)} x={540} y={900} count={60} seed="gx-open" power={36} />
  </AbsoluteFill>
);

// ── 6. The chain ─────────────────────────────────────────────────────────
const Chain: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Background />
      <Head>
        <Line size={72} weight={600}>เพื่อนออกมาเปิดต่อ 🔗</Line>
        <Line delay={sec(0.7)} size={88}>จน<Marker delay={sec(0.9)}>ครบวงโซ่</Marker></Line>
      </Head>
      <Tilt from="bottom" style={{ position: "absolute", top: 560, left: 40 }}>
        <Card w={1000} h={820}>
          <Cuts
            total={durationInFrames}
            shots={[
              { at: 0, el: <Footage name="gx-d" start={19.8} rate={1.4} /> },
              { at: 1.5, el: <Footage name="gx-d" start={32.0} rate={1.4} /> },
              { at: 2.8, el: <Footage name="gx-d" start={44.0} focus={[50, 50]} zoom={[1.0, 1.12]} zoomFrames={120} /> },
            ]}
          />
        </Card>
      </Tilt>
      <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10 }}>
        <Chip delay={sec(2.8)} size={48} bg={C.sun}>🎉 ทุกคนได้ให้และได้รับ</Chip>
      </div>
      <Confetti at={sec(2.8)} x={540} y={900} count={70} seed="gx-chain" power={40} />
    </AbsoluteFill>
  );
};

// ── 7. Screens ───────────────────────────────────────────────────────────
const Screens: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <Head>
      <Line size={84}>ฉาย<Marker delay={6}>โปรเจกเตอร์</Marker> 📽️</Line>
      <Line delay={sec(1.4)} size={84}>หรือ<Marker delay={sec(1.6)}>มือถือ</Marker> 📱</Line>
    </Head>
    <Tilt delay={2} from="left" style={{ position: "absolute", top: 640, left: 30 }}>
      <Laptop width={830}>
        <Footage name="gx-d" start={20.8} />
      </Laptop>
    </Tilt>
    <Tilt delay={sec(1.4)} from="right" style={{ position: "absolute", top: 760, left: 600 }} float={1.6}>
      <Phone width={310}>
        <Footage name="gx-m" start={12.4} />
      </Phone>
    </Tilt>
    <div style={{ position: "absolute", top: 1430, left: SAFE.left + 10 }}>
      <Chip delay={sec(2.4)} size={46} bg={C.sun}>🔊 มีเสียงประกอบ</Chip>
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
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 96, color: C.white, textShadow: "0 10px 34px rgba(20,20,70,0.4)", transform: `scale(${logo})` }}>จับฉลากของขวัญ</div>
        </div>
        <Chip delay={sec(0.5)} size={50} bg={C.sun} style={{ marginTop: 30 }}>✨ ใช้ฟรี ไม่ต้องสมัคร</Chip>
        <div style={{ marginTop: 60 }}>
          <SearchBox query="จับฉลากของขวัญ คุณคูล" at={sec(1.1)} />
        </div>
        <div style={{ marginTop: 34 }}>
          <LetterPop text="khuncool.com/gift-exchange" delay={sec(2.2)} size={54} stagger={1} />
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
      <GiftRow y={1340} at={sec(0.3)} size={130} />
      <Confetti at={sec(2.2)} x={540} y={860} count={70} seed="gx-cta" power={40} />
    </AbsoluteFill>
  );
};

export const GIFT_EXCHANGE: ReelConfig = {
  id: "gift-exchange",
  lead: LEAD,
  scenes: [
    { id: "hook", component: Hook, minSeconds: 3.6, punch: 0, sfx: [{ at: 0.15, sfx: "pop", volume: 0.4 }, { at: LEAD + 2.1, sfx: "pop", volume: 0.5 }] },
    { id: "reveal", component: Reveal, minSeconds: 4.4, sfx: [{ at: 0, sfx: "boom", volume: 0.8 }, { at: 1.3, sfx: "sparkle", volume: 0.5 }] },
    { id: "names", component: Names, minSeconds: 4.4, sfx: [{ at: 2.6, sfx: "pop", volume: 0.5 }] },
    { id: "starter", component: Starter, minSeconds: 4.4, sfx: [{ at: 2.2, sfx: "pop", volume: 0.5 }, { at: 2.4, sfx: "sparkle", volume: 0.5 }] },
    { id: "open", component: Open, minSeconds: 4.2, sfx: [{ at: 1.5, sfx: "boom", volume: 0.6 }, { at: 1.7, sfx: "pop", volume: 0.5 }] },
    { id: "chain", component: Chain, minSeconds: 4.6, sfx: [{ at: 0.9, sfx: "pop", volume: 0.4 }, { at: 2.8, sfx: "sparkle", volume: 0.6 }] },
    { id: "screens", component: Screens, minSeconds: 4.0, sfx: [{ at: 1.6, sfx: "pop", volume: 0.5 }, { at: 2.4, sfx: "pop", volume: 0.4 }] },
    { id: "cta", component: Cta, minSeconds: 5.8, sfx: [{ at: 0, sfx: "boom", volume: 0.8 }, { at: 2.2, sfx: "sparkle", volume: 0.5 }, { at: 3.0, sfx: "pop", volume: 0.6 }] },
  ],
  transitions: ["flash", "flash", "wipe", "circle", "wipe", "circle", "wipe", "flash"],
};

export const GiftExchange = makeReel(GIFT_EXCHANGE);
