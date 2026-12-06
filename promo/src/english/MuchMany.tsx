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
 * English short: "much / many". Same look as EnAtOnInTime (AtOnInTime.tsx).
 * The teacher's own clip (public/footage/en-much.mp4, IMG_7789.MOV from
 * 2.45 s so the first word lands at 0.8 s) plays full frame, mirrored so the
 * wall is on the left; the graphics sit there (x 40–460, y 450–1160), a top
 * bar above her head, and a sentence card over the shirt for the examples.
 *
 * Voice = the clip's own sound, cleaned and levelled to −16 LUFS in
 * public/footage/en-much-voice.wav. No TTS, no Gemini, no music by default.
 */

const sec = (s: number) => Math.round(s * FPS);

/** Flip the clip left–right (she stands left of centre). */
const MIRROR = true;

/**
 * Word onsets in seconds on the trimmed clip: local Whisper word times,
 * snapped to speech starts from ffmpeg silencedetect (−30 dB).
 */
const T = {
  much0: 0.81, many0: 1.7, how: 2.78, // "much กับ many ต่างกันยังไง"
  muchSec: 4.58, muchCount: 6.0, // "much ใช้กับนามนับไม่ได้ เช่น"
  water: 8.52, money: 10.41, sugar: 11.55,
  muchExHead: 12.9, muchEx: 14.87, muchExWord: 15.45, muchTh: 16.83, // "ยกตัวอย่างประโยค" · I don't have much money. · ฉันมีเงินไม่มากนัก
  manySec: 19.01, manyCount: 20.5, manyPlural: 21.05, // "many ใช้กับนามนับได้ พหูพจน์ เช่น"
  books: 22.97, apples: 24.33, cars: 25.69,
  manyExHead: 26.83, manyEx: 28.92, manyExWord: 29.47, manyTh: 30.91, // "ยกตัวอย่างประโยค" · I have many books. · ฉันมีหนังสือเยอะมาก
  end: 33.4, // clip ends; outro holds the last frame
};
const OUTRO = 2.7;
export const EN_MUCH_FRAMES = sec(T.end) + sec(OUTRO);

/** Speech stretches (silencedetect −30 dB), used to duck the music under the voice. */
const SPEECH: [number, number][] = [
  [0.81, 3.46], [4.58, 7.46], [8.52, 8.94], [10.41, 10.77], [11.55, 12.06], [12.9, 14.11], [14.87, 16.19], [16.83, 17.96],
  [19.01, 19.43], [19.93, 22.09], [22.97, 23.31], [24.33, 24.82], [25.69, 26.03], [26.83, 28.09], [28.92, 30.05], [30.91, 32.17],
];

type Word = "much" | "many";
const WORD: Record<Word, { bg: string; fg: string; icon: string; th: string; text: string }> = {
  much: { bg: C.primary, fg: C.white, icon: "💧", th: "นับไม่ได้", text: C.primary },
  many: { bg: C.pink, fg: C.white, icon: "📚", th: "นับได้", text: C.pink },
};
const WORDS: Word[] = ["much", "many"];

/** Which words are lit in the top bar, from each second onward. */
const ACTIVE: [number, Word[]][] = [
  [0, ["much", "many"]],
  [T.muchSec, ["much"]],
  [T.manySec, ["many"]],
  [T.end, ["much", "many"]],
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

/** White pill: "emoji noun", with a faint "much"/"many" in front. */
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
      <span style={{ fontSize: 50 }}>{emoji}</span>
      <span>
        <span style={{ color: WORD[w].text, opacity: 0.55, fontSize: 40 }}>{w} </span>
        {noun}
      </span>
    </div>
  );
};

/** Slides its children off to the left over the last 9 frames of `dur`. */
const Leave: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [dur - 9, dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => t * t });
  return <AbsoluteFill style={{ transform: `translateX(${-k * 700}px) rotate(${-k * 8}deg)`, opacity: 1 - k * 0.6 }}>{children}</AbsoluteFill>;
};

/** Top bar: "🔢 นับได้ไหม?" tag, then much · many, the one being taught lit up. */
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
        🔢 นับ<span style={{ color: C.sun }}>ได้ไหม?</span>
      </div>
      <div style={{ display: "flex", gap: 18, marginTop: 18, alignItems: "center" }}>
        {WORDS.map((w) => (
          <WordPill key={w} w={w} size={84} delay={sec(T[`${w}0` as "much0"])} glow={lit(f, w)} />
        ))}
      </div>
    </div>
  );
};

/** The clip, full frame, with a small punch-in whenever a new part starts. Holds the last frame for the outro. */
const Clip: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const starts = [T.muchSec, T.muchExHead, T.manySec, T.manyExHead, T.end].map(sec);
  const last = [...starts].reverse().find((s) => f >= s);
  const punch = last === undefined ? 0 : Math.max(0, 1 - spring({ frame: f - last, fps, config: { damping: 12, stiffness: 180 } })) * 0.035;
  const outroZoom = interpolate(f, [sec(T.end), EN_MUCH_FRAMES], [1, 1.05], { extrapolateLeft: "clamp" });
  const video = (
    <OffthreadVideo src={staticFile("footage/en-much.mp4")} muted style={{ width: W, height: H, objectFit: "cover", transform: MIRROR ? "scaleX(-1)" : undefined }} />
  );
  return (
    <AbsoluteFill style={{ transform: `scale(${(1 + punch) * outroZoom})`, transformOrigin: "55% 35%" }}>
      {f < sec(T.end) ? video : <Freeze frame={sec(T.end) - 2}>{video}</Freeze>}
    </AbsoluteFill>
  );
};

// ── Parts ─────────────────────────────────────────────────────────────────

/** 0 → muchSec: 💧 vs 📚 on a see-saw, then "ต่างกันยังไง?" when she asks. */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const a = usePop(sec(T.much0) - 4, 10, 180);
  const b = usePop(sec(T.many0) - 4, 10, 180);
  const tilt = Math.sin(f / 9) * 10;
  return (
    <Leave dur={sec(T.muchSec)}>
      <div style={{ position: "absolute", left: 60, top: 500, width: 400, height: 240, filter: "drop-shadow(0 18px 20px rgba(10,12,40,0.35))" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 400, height: 200, transform: `rotate(${tilt}deg)`, transformOrigin: "50% 100%" }}>
          <div style={{ position: "absolute", left: 10, bottom: 0, fontSize: 150, lineHeight: 1, transform: `scale(${a})` }}>💧</div>
          <div style={{ position: "absolute", right: 10, bottom: 0, fontSize: 150, lineHeight: 1, transform: `scale(${b})` }}>📚</div>
          <div style={{ position: "absolute", left: 0, bottom: -14, width: 400, height: 14, borderRadius: 7, background: C.white, opacity: Math.min(1, a * 2) }} />
        </div>
        <div style={{ position: "absolute", left: 175, top: 200, fontSize: 50, lineHeight: 1, opacity: Math.min(1, a * 2) }}>🔺</div>
      </div>
      <div style={{ position: "absolute", left: 40, top: 800 }}>
        <Shake at={sec(T.how) + 6} amp={12}>
          <Line delay={sec(T.how)} size={74} style={{ background: C.ink, padding: "10px 34px 16px", borderRadius: 30, textShadow: "none" }}>
            ต่างกันยังไง? 🤔
          </Line>
        </Shake>
      </div>
    </Leave>
  );
};

type RuleProps = {
  w: Word; from: number; to: number;
  rule: { text: string; at: number; size?: number }[];
  examples: { noun: string; emoji: string; at: number }[];
};

/** The rule: card with the word, its icon and "ใช้กับ …", then the examples popping in below. */
const Rule: React.FC<RuleProps> = ({ w, from, to, rule, examples }) => {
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
              <WordPill w={w} size={90} delay={4} />
              <div style={{ fontSize: 72, lineHeight: 1, transform: `rotate(${Math.sin(f / 7) * 8}deg) translateY(${Math.sin(f / 9) * 5}px)` }}>{icon}</div>
            </div>
            <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 38, color: C.inkSoft, marginTop: 18, opacity: f >= rel(rule[0].at) - 4 ? 1 : 0 }}>
              ใช้กับนาม
            </div>
            {rule.map((r) => (
              <Line key={r.text} delay={rel(r.at)} size={r.size ?? 70} color={C.ink} style={{ textShadow: "none", lineHeight: 1.18 }}>
                {r.text}
              </Line>
            ))}
          </div>
        </Tilt>
        {examples.map((e) => (
          <Example key={e.noun} w={w} noun={e.noun} emoji={e.emoji} delay={rel(e.at)} />
        ))}
      </div>
    </Leave>
  );
};

type Sentence = { w: Word; before: string; after: string; th: string; at: number; wordAt: number; thAt: number };
const SENTENCES: Record<Word, Sentence> = {
  much: { w: "much", before: "I don't have ", after: " money.", th: "ฉันมีเงินไม่มากนัก", at: T.muchEx, wordAt: T.muchExWord, thAt: T.muchTh },
  many: { w: "many", before: "I have ", after: " books.", th: "ฉันมีหนังสือเยอะมาก", at: T.manyEx, wordAt: T.manyExWord, thAt: T.manyTh },
};

/** "ยกตัวอย่างประโยค": blue head + a reminder chip on the left, the sentence on a card over the shirt. */
const Example2: React.FC<{ w: Word; from: number; to: number }> = ({ w, from, to }) => {
  const rel = (s: number) => sec(s) - sec(from);
  const s = SENTENCES[w];
  const dur = sec(to) - sec(from);
  const chip = usePop(rel(from) + 14, 9, 220);
  return (
    <Leave dur={dur}>
      <div style={{ position: "absolute", left: 40, top: 450, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18 }}>
        <Tilt from="left">
          <div style={{ width: 400, padding: "20px 30px 26px", borderRadius: 34, background: C.primary, boxShadow: "0 30px 60px rgba(10,12,40,0.35)" }}>
            <Line size={64} style={{ textShadow: "none" }}>ยกตัวอย่าง</Line>
            <Line delay={6} size={64} style={{ textShadow: "none" }}>ประโยค ✍️</Line>
          </div>
        </Tilt>
        <div
          style={{
            display: "flex", alignItems: "center", gap: 14, padding: "10px 26px 10px 12px", borderRadius: 999, background: C.white,
            boxShadow: "0 12px 26px rgba(10,12,40,0.3)", fontFamily: FONT, fontWeight: 700, fontSize: 42, color: C.ink,
            opacity: Math.min(1, chip * 2), transform: `translateX(${(1 - chip) * -160}px) scale(${chip})`, transformOrigin: "left center",
          }}
        >
          <WordPill w={w} size={50} />
          <span style={{ fontSize: 40 }}>{WORD[w].icon}</span>
          {WORD[w].th}
        </div>
      </div>
      <Sequence from={rel(s.at) - 6} layout="none">
        <Tilt from="bottom" float={0.4} style={{ position: "absolute", left: 40, top: 1100 }}>
          <div style={{ width: 860, padding: "26px 36px 22px", borderRadius: 36, background: "rgba(255,255,255,0.96)", boxShadow: "0 30px 60px rgba(10,12,40,0.4)" }}>
            <SentenceRow s={s} delay={6} markAt={rel(s.wordAt) - rel(s.at) + 6} thAt={rel(s.thAt) - rel(s.at) + 6} size={62} />
          </div>
        </Tilt>
      </Sequence>
    </Leave>
  );
};

const SentenceRow: React.FC<{ s: Sentence; delay: number; markAt: number; thAt: number; size: number }> = ({ s, delay, markAt, thAt, size }) => (
  <div style={{ marginBottom: 10 }}>
    <Line delay={delay} size={size} latin color={C.ink} style={{ textShadow: "none", lineHeight: 1.25, whiteSpace: "nowrap" }}>
      {s.before}
      <Marker delay={markAt} color={WORD[s.w].bg} textColor={WORD[s.w].fg}>{s.w}</Marker>
      {s.after}
    </Line>
    <Line delay={thAt} size={size * 0.62} weight={600} color={C.inkSoft} style={{ textShadow: "none", lineHeight: 1.2 }}>
      {s.th}
    </Line>
  </div>
);

/** After the clip: recap of both rules + follow button on the left, both sentences on the card. */
const Outro: React.FC = () => {
  const beat = useBeat(8);
  const btn = usePop(14, 9, 200);
  return (
    <>
      <div style={{ position: "absolute", left: 40, top: 450, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18 }}>
        <Tilt from="left">
          <div style={{ minWidth: 400, whiteSpace: "nowrap", padding: "22px 30px 26px", borderRadius: 34, background: "rgba(255,255,255,0.96)", boxShadow: "0 30px 60px rgba(10,12,40,0.35)" }}>
            <Line size={42} weight={600} color={C.inkSoft} style={{ textShadow: "none" }}>สรุป 📌</Line>
            {WORDS.map((w, i) => (
              <div key={w} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 12 }}>
                <WordPill w={w} size={58} delay={4 + i * 4} />
                <Line delay={6 + i * 4} size={50} color={C.ink} style={{ textShadow: "none" }}>
                  {WORD[w].icon} {WORD[w].th}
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
      {/* both sentences together so the ending can be screenshotted */}
      <Tilt from="bottom" float={0.4} style={{ position: "absolute", left: 40, top: 1100 }}>
        <div style={{ width: 860, padding: "24px 36px 16px", borderRadius: 36, background: "rgba(255,255,255,0.96)", boxShadow: "0 30px 60px rgba(10,12,40,0.4)" }}>
          {WORDS.map((w, i) => (
            <SentenceRow key={w} s={SENTENCES[w]} delay={2 + i * 6} markAt={8 + i * 6} thAt={6 + i * 6} size={58} />
          ))}
        </div>
      </Tilt>
      <Confetti at={4} x={300} y={700} count={50} seed="en-much-outro" />
      <Sparkles x={40} y={430} w={440} h={330} at={6} count={8} seed="en-much-sp" />
    </>
  );
};

// ── Sound ─────────────────────────────────────────────────────────────────
type Sfx = "pop" | "boom" | "sparkle" | "whoosh";
const CUES: [number, Sfx, number][] = [
  [T.much0, "pop", 0.3], [T.many0, "pop", 0.3],
  ...[T.muchSec, T.muchExHead, T.manySec, T.manyExHead, T.end].map((t): [number, Sfx, number] => [t - 0.15, "whoosh", 0.4]),
  ...[T.water, T.money, T.sugar, T.books, T.apples, T.cars].map((t): [number, Sfx, number] => [t, "pop", 0.32]),
  ...[T.muchExWord, T.manyExWord].map((t): [number, Sfx, number] => [t, "sparkle", 0.3]),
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

const MuchMany: React.FC<Props> = ({ music, beats }) => {
  useFonts();
  const total = EN_MUCH_FRAMES;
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
        {part(0, T.muchSec, <Hook />, "hook")}
        {part(T.muchSec, T.muchExHead, (
          <Rule w="much" from={T.muchSec} to={T.muchExHead}
            rule={[{ text: "นับไม่ได้", at: T.muchCount }]}
            examples={[{ noun: "water", emoji: "💧", at: T.water }, { noun: "money", emoji: "💰", at: T.money }, { noun: "sugar", emoji: "🍬", at: T.sugar }]} />
        ), "much")}
        {part(T.muchExHead, T.manySec, <Example2 w="much" from={T.muchExHead} to={T.manySec} />, "much-ex")}
        {part(T.manySec, T.manyExHead, (
          <Rule w="many" from={T.manySec} to={T.manyExHead}
            rule={[{ text: "นับได้", at: T.manyCount }, { text: "(พหูพจน์)", at: T.manyPlural, size: 52 }]}
            examples={[{ noun: "books", emoji: "📚", at: T.books }, { noun: "apples", emoji: "🍎", at: T.apples }, { noun: "cars", emoji: "🚗", at: T.cars }]} />
        ), "many")}
        {part(T.manyExHead, T.end, <Example2 w="many" from={T.manyExHead} to={T.end} />, "many-ex")}
        <Sequence from={sec(T.end)} name="outro"><Outro /></Sequence>
        <TopBar />
        <Audio src={staticFile("footage/en-much-voice.wav")} />
        {CUES.map(([t, sfx, v], i) => (
          <Sequence key={i} from={sec(t)} layout="none"><Audio src={staticFile(`sfx/${sfx}.wav`)} volume={v} /></Sequence>
        ))}
        {music ? <Audio src={staticFile(`music/${music}`)} trimBefore={Math.round((beats?.start ?? 0) * FPS)} volume={musicVolume} /> : null}
      </AbsoluteFill>
    </BeatContext.Provider>
  );
};

/** Registered in Root.tsx. */
export const EnMuchMany: React.FC = () => (
  <Composition
    id="EnMuchMany"
    component={MuchMany}
    width={W}
    height={H}
    fps={FPS}
    durationInFrames={EN_MUCH_FRAMES}
    defaultProps={{ music: null, beats: null } satisfies Props as Props}
    calculateMetadata={async ({ props }) => {
      const beats: Beats | null = props.music
        ? await fetch(staticFile("music/beats.json")).then((r) => (r.ok ? r.json() : null)).catch(() => null)
        : null;
      return { props: { ...props, beats } };
    }}
  />
);
