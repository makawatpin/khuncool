import React from "react";
import {
  AbsoluteFill, Audio, Composition, Freeze, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import { BeatContext, Confetti, Marker, Shake, Sparkles, Tilt, useBeat } from "../components/fx";
import { Line, usePop } from "../components/ui";
import { useFonts } from "../Reel";
import { C, FONT, FONT_LATIN, FPS, H, W } from "../theme";
import type { Beats } from "../timeline";

/**
 * English short: "a / an / the". Same look as EnAtOnInTime (AtOnInTime.tsx).
 * The teacher's own clip (public/footage/en-article.mp4, IMG_7761.MOV
 * 0.7–42.6 s, so the first word lands at 0.8 s) plays full frame, mirrored so
 * the wall is on the left; the graphics sit there (x 40–490, y 450–1160), a
 * top bar above her head, and a sentence card over the shirt for the examples.
 *
 * Voice = the clip's own sound, cleaned and levelled to −16 LUFS in
 * public/footage/en-article-voice.wav. No TTS, no Gemini, no music by default.
 */

const sec = (s: number) => Math.round(s * FPS);

/** Flip the clip left–right (she stands left of centre). */
const MIRROR = true;

/**
 * Word onsets in seconds on the trimmed clip: local Whisper word times,
 * snapped to speech starts from ffmpeg silencedetect (−30 dB).
 */
const T = {
  a0: 0.81, an0: 1.25, the0: 1.7, how: 2.47, // "a an the ใช้ยังไง"
  aSec: 3.82, aLabel: 5.38, aRule: 6.8, aDog: 8.89, aBook: 10.17, // "a หรือ อะ ใช้กับคำที่ขึ้นต้นด้วยเสียงพยัญชนะ เช่น a dog, a book"
  anSec: 11.84, anLabel: 12.58, anRule: 13.9, anApple: 15.97, anEgg: 17.55, // "an ใช้กับคำที่ขึ้นต้นด้วยเสียงสระ เช่น an apple, an egg"
  theSec: 19.15, theLabel: 19.97, theRule: 21.28, theSun: 23.52, theDoor: 24.95, // "the ใช้กับคำที่ระบุเจาะจง เช่น the sun, the door"
  exSec: 26.4, exHead: 26.54, // "ยกตัวอย่างประโยค เช่น"
  ex1: 29.2, ex1w: 29.6, ex1th: 30.75, // I have a dog. · ฉันมีหมาหนึ่งตัว
  ex2: 33.43, ex2w: 34.0, ex2th: 36.21, // She eats an apple. · เธอกินแอปเปิ้ล
  ex3: 38.36, ex3w: 38.7, ex3th: 40.17, // Close the door. · ปิดประตู
  end: 41.85, // clip ends; outro holds the last frame
};
const OUTRO = 2.7;
export const EN_ART_FRAMES = sec(T.end) + sec(OUTRO);

/** Speech stretches (silencedetect −30 dB), used to duck the music under the voice. */
const SPEECH: [number, number][] = [
  [0.81, 2.19], [2.47, 3.09], [3.82, 4.73], [5.38, 7.46], [7.99, 8.39], [8.89, 9.26], [10.17, 10.52], [11.84, 12.26], [12.58, 14.46],
  [14.95, 15.39], [15.97, 16.74], [17.55, 18.04], [19.15, 19.48], [19.97, 21.05], [21.28, 22.09], [22.44, 22.82], [23.52, 24.16],
  [24.95, 25.62], [26.54, 27.87], [29.2, 30.1], [30.75, 32.07], [33.43, 34.84], [36.21, 37.19], [38.36, 39.13], [40.17, 40.96],
];

type Word = "a" | "an" | "the";
const WORD: Record<Word, { bg: string; fg: string; text: string; icon: string; th: string }> = {
  a: { bg: C.sun, fg: C.ink, text: "#d99a00", icon: "🐶", th: "เสียงพยัญชนะ" },
  an: { bg: C.primary, fg: C.white, text: C.primary, icon: "🍎", th: "เสียงสระ" },
  the: { bg: C.pink, fg: C.white, text: C.pink, icon: "👉", th: "ระบุเจาะจง" },
};
const WORDS: Word[] = ["a", "an", "the"];

/** Which words are lit in the top bar, from each second onward. */
const ACTIVE: [number, Word[]][] = [
  [0, ["a", "an", "the"]],
  [T.aSec, ["a"]],
  [T.anSec, ["an"]],
  [T.theSec, ["the"]],
  [T.exSec, []],
  [T.ex1w, ["a"]],
  [T.ex2w, ["an"]],
  [T.ex3w, ["the"]],
  [T.end, ["a", "an", "the"]],
];

/** 0..1 how lit `w` is at frame f, easing over 6 frames at each switch. */
function lit(f: number, w: Word) {
  let i = 0;
  while (i + 1 < ACTIVE.length && f >= sec(ACTIVE[i + 1][0])) i++;
  const now = ACTIVE[i][1].includes(w) ? 1 : 0;
  if (i === 0) return now;
  const before = ACTIVE[i - 1][1].includes(w) ? 1 : 0;
  return interpolate(f - sec(ACTIVE[i][0]), [0, 6], [before, now], { extrapolateRight: "clamp" });
}

// ── Pieces ────────────────────────────────────────────────────────────────

/** Solid pill with the word in its colour. */
const WordPill: React.FC<{ w: Word; size: number; delay?: number; glow?: number }> = ({ w, size, delay = 0, glow = 1 }) => {
  const pop = usePop(delay, 8, 240);
  const beat = useBeat(6);
  const { bg, fg } = WORD[w];
  return (
    <div
      style={{
        display: "inline-block", fontFamily: FONT_LATIN, fontWeight: 700, fontSize: size, lineHeight: 1, color: fg, background: bg,
        padding: `${size * 0.14}px ${size * 0.42}px ${size * 0.2}px`, borderRadius: size * 0.36,
        boxShadow: `0 ${10 + glow * 8}px ${20 + glow * 14}px rgba(10,12,40,${0.18 + glow * 0.17})`,
        opacity: Math.min(1, pop * 2) * (0.42 + glow * 0.58),
        transform: `scale(${pop * (0.86 + glow * 0.14) * (1 + glow * beat * 0.05)}) rotate(${(1 - pop) * -16}deg)`,
      }}
    >
      {w}
    </div>
  );
};

/** Small ink chip for a letter (b, c, a, e …). */
const Subject: React.FC<{ text: string; delay: number; latin?: boolean }> = ({ text, delay, latin = true }) => {
  const pop = usePop(delay, 8, 260);
  return (
    <div
      style={{
        display: "inline-block", fontFamily: latin ? FONT_LATIN : FONT, fontWeight: 700, fontSize: 40, lineHeight: 1, color: C.white, background: C.ink,
        padding: "8px 15px 10px", borderRadius: 18, opacity: Math.min(1, pop * 2),
        transform: `scale(${pop}) translateY(${(1 - pop) * 20}px)`,
      }}
    >
      {text}
    </div>
  );
};

/** White pill: "word noun emoji", the word in its colour. */
const Example: React.FC<{ w: Word; noun: string; emoji: string; delay: number }> = ({ w, noun, emoji, delay }) => {
  const pop = usePop(delay, 8, 240);
  return (
    <div
      style={{
        display: "inline-flex", alignItems: "center", gap: 14, padding: "12px 30px 14px", borderRadius: 999, background: C.white,
        fontFamily: FONT_LATIN, fontWeight: 700, fontSize: 56, lineHeight: 1.1, color: C.ink, whiteSpace: "nowrap",
        boxShadow: "0 14px 30px rgba(10,12,40,0.3)", opacity: Math.min(1, pop * 2),
        transform: `translateX(${(1 - pop) * -120}px) scale(${pop}) rotate(${(1 - pop) * 10}deg)`, transformOrigin: "left center",
      }}
    >
      <span>
        <span style={{ color: WORD[w].text }}>{w}</span> {noun}
      </span>
      <span style={{ fontSize: 50 }}>{emoji}</span>
    </div>
  );
};

/** Slides its children off to the left over the last 9 frames of `dur`. */
const Leave: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [dur - 9, dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => t * t });
  return <AbsoluteFill style={{ transform: `translateX(${-k * 700}px) rotate(${-k * 8}deg)`, opacity: 1 - k * 0.6 }}>{children}</AbsoluteFill>;
};

/** Top bar: "📝 ใช้ยังไง?" tag, then a · an · the, the one being taught lit up. */
const TopBar: React.FC = () => {
  const f = useCurrentFrame();
  const tag = usePop(-12, 10, 200);
  return (
    <div style={{ position: "absolute", left: 60, top: 212 }}>
      <div
        style={{
          display: "inline-block", fontFamily: FONT, fontWeight: 700, fontSize: 44, color: C.white, background: C.ink,
          padding: "8px 28px 10px", borderRadius: 999, boxShadow: "0 12px 26px rgba(10,12,40,0.3)",
          opacity: Math.min(1, tag * 2), transform: `scale(${tag})`, transformOrigin: "left center",
        }}
      >
        📝 ใช้<span style={{ color: C.sun }}>ยังไง?</span>
      </div>
      <div style={{ display: "flex", gap: 18, marginTop: 18, alignItems: "center" }}>
        {WORDS.map((w) => (
          <WordPill key={w} w={w} size={80} delay={sec(T[`${w}0` as "a0"])} glow={lit(f, w)} />
        ))}
      </div>
    </div>
  );
};

/** The clip, full frame, with a small punch-in whenever a new part starts. Holds the last frame for the outro. */
const Clip: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const starts = [T.aSec, T.anSec, T.theSec, T.exSec, T.end].map(sec);
  const last = [...starts].reverse().find((s) => f >= s);
  const punch = last === undefined ? 0 : Math.max(0, 1 - spring({ frame: f - last, fps, config: { damping: 12, stiffness: 180 } })) * 0.035;
  const outroZoom = interpolate(f, [sec(T.end), EN_ART_FRAMES], [1, 1.05], { extrapolateLeft: "clamp" });
  const video = (
    <OffthreadVideo src={staticFile("footage/en-article.mp4")} muted style={{ width: W, height: H, objectFit: "cover", transform: MIRROR ? "scaleX(-1)" : undefined }} />
  );
  return (
    <AbsoluteFill style={{ transform: `scale(${(1 + punch) * outroZoom})`, transformOrigin: "55% 35%" }}>
      {f < sec(T.end) ? video : <Freeze frame={sec(T.end) - 2}>{video}</Freeze>}
    </AbsoluteFill>
  );
};

// ── Parts ─────────────────────────────────────────────────────────────────

/** 0 → aSec: a big swaying 🤷, then "ใช้ยังไง?" when she asks. */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const pop = usePop(-8, 10, 160);
  return (
    <Leave dur={sec(T.aSec)}>
      <div
        style={{
          position: "absolute", left: 80, top: 480, fontSize: 220, lineHeight: 1, filter: "drop-shadow(0 18px 20px rgba(10,12,40,0.35))",
          transform: `scale(${pop}) rotate(${Math.sin(f / 5) * 10}deg)`, transformOrigin: "50% 80%",
        }}
      >
        🤷
      </div>
      <div style={{ position: "absolute", left: 40, top: 780 }}>
        <Shake at={sec(T.how) + 6} amp={12}>
          <Line delay={sec(T.how)} size={78} style={{ background: C.ink, padding: "10px 34px 16px", borderRadius: 30, textShadow: "none" }}>
            ใช้ยังไง? 🤔
          </Line>
        </Shake>
      </div>
    </Leave>
  );
};

type SectionProps = {
  w: Word; from: number; to: number;
  label: { text: string; at: number };
  note: { text: string; at: number };
  chips?: { text: string; at: number }[];
  examples: { noun: string; emoji: string; at: number }[];
};

/** One word: card with the word, its icon, the rule (+ letter chips), then the examples popping in below. */
const Section: React.FC<SectionProps> = ({ w, from, to, label, note, chips = [], examples }) => {
  const f = useCurrentFrame();
  const rel = (s: number) => sec(s) - sec(from);
  const { bg, icon } = WORD[w];
  return (
    <Leave dur={sec(to) - sec(from)}>
      <div style={{ position: "absolute", left: 40, top: 450, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18 }}>
        <Tilt from="left">
          <div
            style={{
              width: 450, padding: "24px 30px 28px", borderRadius: 36, background: "rgba(255,255,255,0.96)",
              boxShadow: "0 30px 60px rgba(10,12,40,0.35)", borderTop: `14px solid ${bg}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <WordPill w={w} size={100} delay={4} />
              <div style={{ fontSize: 80, lineHeight: 1, transform: `rotate(${Math.sin(f / 7) * 8}deg) translateY(${Math.sin(f / 9) * 5}px)` }}>{icon}</div>
            </div>
            <Line delay={rel(label.at)} size={44} weight={600} color={C.inkSoft} style={{ textShadow: "none", marginTop: 16 }}>
              {label.text}
            </Line>
            <Line delay={rel(note.at)} size={60} color={C.ink} style={{ textShadow: "none", marginTop: 4, whiteSpace: "nowrap" }}>
              {note.text}
            </Line>
            {chips.length ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 9, marginTop: 12 }}>
                {chips.map((c) => (
                  <Subject key={c.text} text={c.text} delay={rel(c.at)} />
                ))}
              </div>
            ) : null}
          </div>
        </Tilt>
        {examples.map((e) => (
          <Example key={e.noun} w={w} noun={e.noun} emoji={e.emoji} delay={rel(e.at)} />
        ))}
      </div>
    </Leave>
  );
};

type Sentence = { w: Word; before: string; after: string; th: string; at: number; wAt: number; thAt: number };
const SENTENCES: Sentence[] = [
  { w: "a", before: "I have ", after: " dog.", th: "ฉันมีหมาหนึ่งตัว", at: T.ex1, wAt: T.ex1w, thAt: T.ex1th },
  { w: "an", before: "She eats ", after: " apple.", th: "เธอกินแอปเปิ้ล", at: T.ex2, wAt: T.ex2w, thAt: T.ex2th },
  { w: "the", before: "Close ", after: " door.", th: "ปิดประตู", at: T.ex3, wAt: T.ex3w, thAt: T.ex3th },
];

/** exSec → end: "ยกตัวอย่างประโยค" + recap on the left, sentences on a card over the shirt. */
const Examples: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + sec(T.exSec); // composition frame
  const rel = (s: number) => sec(s) - sec(T.exSec);
  const leftDur = sec(T.end) - sec(T.exSec);
  const cardFrom = rel(T.ex1) - 6;
  return (
    <>
      <Sequence durationInFrames={leftDur} layout="none">
        <Leave dur={leftDur}>
          <div style={{ position: "absolute", left: 40, top: 450, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 16 }}>
            <Tilt from="left">
              <div style={{ width: 400, padding: "20px 30px 26px", borderRadius: 34, background: C.primary, boxShadow: "0 30px 60px rgba(10,12,40,0.35)" }}>
                <Line delay={rel(T.exHead)} size={64} style={{ textShadow: "none" }}>ยกตัวอย่าง</Line>
                <Line delay={rel(T.exHead) + 6} size={64} style={{ textShadow: "none" }}>ประโยค ✍️</Line>
              </div>
            </Tilt>
            {WORDS.map((w, i) => (
              <RecapRow key={w} w={w} delay={rel(T.exHead) + 16 + i * 5} glow={lit(g, w)} />
            ))}
          </div>
        </Leave>
      </Sequence>
      {/* sentence card: stays through the outro so the three examples can be screenshotted */}
      <Sequence from={cardFrom} layout="none">
        <Tilt from="bottom" float={0.4} style={{ position: "absolute", left: 40, top: 1060 }}>
          <div style={{ width: 860, padding: "22px 34px 14px", borderRadius: 36, background: "rgba(255,255,255,0.96)", boxShadow: "0 30px 60px rgba(10,12,40,0.4)" }}>
            {SENTENCES.map((s) => (
              <SentenceRow key={s.w} s={s} delay={rel(s.at) - cardFrom} markAt={rel(s.wAt) - cardFrom} thAt={rel(s.thAt) - cardFrom} />
            ))}
          </div>
        </Tilt>
      </Sequence>
    </>
  );
};

const RecapRow: React.FC<{ w: Word; delay: number; glow: number }> = ({ w, delay, glow }) => {
  const pop = usePop(delay, 9, 220);
  return (
    <div
      style={{
        display: "flex", alignItems: "center", gap: 14, padding: "10px 26px 10px 12px", borderRadius: 999, background: C.white,
        boxShadow: `0 12px 26px rgba(10,12,40,${0.2 + glow * 0.15})`, fontFamily: FONT, fontWeight: 700, fontSize: 38, color: C.ink, whiteSpace: "nowrap",
        opacity: Math.min(1, pop * 2) * (0.7 + glow * 0.3),
        transform: `translateX(${(1 - pop) * -160 + glow * 14}px) scale(${pop * (0.94 + glow * 0.1)})`, transformOrigin: "left center",
      }}
    >
      <WordPill w={w} size={46} />
      <span style={{ fontSize: 36 }}>{WORD[w].icon}</span>
      {WORD[w].th}
    </div>
  );
};

const SentenceRow: React.FC<{ s: Sentence; delay: number; markAt: number; thAt: number }> = ({ s, delay, markAt, thAt }) => {
  const f = useCurrentFrame();
  if (f < delay - 2) return null; // the card grows one row at a time
  return (
    <div style={{ marginBottom: 12 }}>
      <Line delay={delay} size={52} latin color={C.ink} style={{ textShadow: "none", lineHeight: 1.25, whiteSpace: "nowrap" }}>
        {s.before}
        <Marker delay={markAt} color={WORD[s.w].bg} textColor={WORD[s.w].fg}>{s.w}</Marker>
        {s.after}
      </Line>
      <Line delay={thAt} size={34} weight={600} color={C.inkSoft} style={{ textShadow: "none", lineHeight: 1.2 }}>
        {s.th}
      </Line>
    </div>
  );
};

/** After the clip: recap of the three words + follow button, confetti once. */
const Outro: React.FC = () => {
  const beat = useBeat(8);
  const btn = usePop(14, 9, 200);
  return (
    <>
      <div style={{ position: "absolute", left: 40, top: 450, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 20 }}>
        <Tilt from="left">
          <div style={{ minWidth: 400, whiteSpace: "nowrap", padding: "22px 30px 24px", borderRadius: 34, background: "rgba(255,255,255,0.96)", boxShadow: "0 30px 60px rgba(10,12,40,0.35)" }}>
            <Line size={42} weight={600} color={C.inkSoft} style={{ textShadow: "none" }}>สรุป 📌</Line>
            {WORDS.map((w, i) => (
              <div key={w} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 12 }}>
                <WordPill w={w} size={52} delay={4 + i * 4} />
                <Line delay={6 + i * 4} size={42} latin={false} color={C.ink} style={{ textShadow: "none" }}>
                  {WORD[w].th}
                </Line>
              </div>
            ))}
          </div>
        </Tilt>
        <div
          style={{
            fontFamily: FONT, fontWeight: 700, fontSize: 58, color: C.white, background: C.pink, padding: "16px 44px 20px", borderRadius: 999,
            boxShadow: "0 18px 36px rgba(255,107,154,0.5)", opacity: Math.min(1, btn * 2),
            transform: `scale(${btn * (1 + beat * 0.08)}) rotate(${(1 - btn) * -12}deg)`, transformOrigin: "left center",
          }}
        >
          ➕ กดติดตาม
        </div>
      </div>
      <Confetti at={4} x={300} y={700} count={50} seed="en-art-outro" />
      <Sparkles x={40} y={430} w={440} h={330} at={6} count={8} seed="en-art-sp" />
    </>
  );
};

// ── Sound ─────────────────────────────────────────────────────────────────
type Sfx = "pop" | "boom" | "sparkle" | "whoosh";
const CUES: [number, Sfx, number][] = [
  [T.a0, "pop", 0.3], [T.an0, "pop", 0.3], [T.the0, "pop", 0.3],
  ...[T.aSec, T.anSec, T.theSec, T.exSec, T.ex1 - 0.2, T.end].map((t): [number, Sfx, number] => [t - 0.15, "whoosh", 0.4]),
  ...[T.aDog, T.aBook, T.anApple, T.anEgg, T.theSun, T.theDoor].map((t): [number, Sfx, number] => [t, "pop", 0.32]),
  ...[T.ex1w, T.ex2w, T.ex3w].map((t): [number, Sfx, number] => [t, "sparkle", 0.3]),
  [T.end + 0.15, "boom", 0.45], [T.end + 0.3, "sparkle", 0.4],
];

/** 0..1 how much she is talking at frame f (ramps in 6 frames before, out 8 after). */
function talking(f: number) {
  let w = 0;
  for (const [a, b] of SPEECH) {
    w = Math.max(w, interpolate(f, [sec(a) - 6, sec(a), sec(b), sec(b) + 8], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return w;
}

// ── Composition ───────────────────────────────────────────────────────────
type Props = { music: string | null; beats: Beats | null };

const Articles: React.FC<Props> = ({ music, beats }) => {
  useFonts();
  const total = EN_ART_FRAMES;
  const musicVolume = (f: number) => {
    const fade = Math.min(interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [total - 40, total], [1, 0], { extrapolateLeft: "clamp" }));
    return (0.2 - 0.12 * talking(f)) * fade;
  };
  const part = (from: number, to: number, el: React.ReactNode, name: string) => (
    <Sequence from={sec(from)} durationInFrames={sec(to) - sec(from)} name={name}>{el}</Sequence>
  );
  return (
    <BeatContext.Provider value={{ periodFrames: beats ? beats.period * FPS : 0, sceneFrom: 0 }}>
      <AbsoluteFill style={{ background: "#000" }}>
        <Clip />
        {part(0, T.aSec, <Hook />, "hook")}
        {part(T.aSec, T.anSec, (
          <Section w="a" from={T.aSec} to={T.anSec}
            label={{ text: "ใช้กับคำที่ขึ้นต้นด้วย", at: T.aLabel }}
            note={{ text: "เสียงพยัญชนะ", at: T.aRule }}
            chips={["b", "c", "d", "k", "…"].map((text, i) => ({ text, at: T.aRule + 0.4 + i * 0.15 }))}
            examples={[{ noun: "dog", emoji: "🐶", at: T.aDog }, { noun: "book", emoji: "📕", at: T.aBook }]} />
        ), "a")}
        {part(T.anSec, T.theSec, (
          <Section w="an" from={T.anSec} to={T.theSec}
            label={{ text: "ใช้กับคำที่ขึ้นต้นด้วย", at: T.anLabel }}
            note={{ text: "เสียงสระ", at: T.anRule }}
            chips={["a", "e", "i", "o", "u"].map((text, i) => ({ text, at: T.anRule + 0.4 + i * 0.15 }))}
            examples={[{ noun: "apple", emoji: "🍎", at: T.anApple }, { noun: "egg", emoji: "🥚", at: T.anEgg }]} />
        ), "an")}
        {part(T.theSec, T.exSec, (
          <Section w="the" from={T.theSec} to={T.exSec}
            label={{ text: "ใช้กับคำที่", at: T.theLabel }}
            note={{ text: "ระบุเจาะจง", at: T.theRule }}
            examples={[{ noun: "sun", emoji: "☀️", at: T.theSun }, { noun: "door", emoji: "🚪", at: T.theDoor }]} />
        ), "the")}
        <Sequence from={sec(T.exSec)} name="examples"><Examples /></Sequence>
        <Sequence from={sec(T.end)} name="outro"><Outro /></Sequence>
        <TopBar />
        <Audio src={staticFile("footage/en-article-voice.wav")} />
        {CUES.map(([t, sfx, v], i) => (
          <Sequence key={i} from={sec(t)} layout="none"><Audio src={staticFile(`sfx/${sfx}.wav`)} volume={v} /></Sequence>
        ))}
        {music ? <Audio src={staticFile(`music/${music}`)} trimBefore={Math.round((beats?.start ?? 0) * FPS)} volume={musicVolume} /> : null}
      </AbsoluteFill>
    </BeatContext.Provider>
  );
};

/** Registered in Root.tsx. */
export const EnArticles: React.FC = () => (
  <Composition
    id="EnArticles"
    component={Articles}
    width={W}
    height={H}
    fps={FPS}
    durationInFrames={EN_ART_FRAMES}
    defaultProps={{ music: null, beats: null } satisfies Props as Props}
    calculateMetadata={async ({ props }) => {
      const beats: Beats | null = props.music
        ? await fetch(staticFile("music/beats.json")).then((r) => (r.ok ? r.json() : null)).catch(() => null)
        : null;
      return { props: { ...props, beats } };
    }}
  />
);
