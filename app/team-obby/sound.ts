/*
 * Course sounds made on the spot with Web Audio, so the game ships no audio
 * files: a springy jump, a soft landing, a boing for bounce pads, a splash,
 * a chime for right answers, a buzz for wrong ones, countdown beeps and a
 * little fanfare at each checkpoint and at the finish.
 */

let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuf) return noiseBuf;
  const len = Math.floor(c.sampleRate * 0.8);
  noiseBuf = c.createBuffer(1, len, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function burst(c: AudioContext, at: number, dur: number, gain: number, type: BiquadFilterType, f0: number, f1: number) {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(f0, at);
  filter.frequency.exponentialRampToValueAtTime(f1, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(at);
  src.stop(at + dur + 0.02);
}

function tone(c: AudioContext, at: number, freq: number, dur: number, gain: number, type: OscillatorType = "sine", endFreq?: number) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

const play = (fn: (c: AudioContext, t: number) => void) => () => {
  const c = audio();
  if (c) fn(c, c.currentTime);
};

export const sfx = {
  unlock() {
    audio();
  },
  jump: play((c, t) => tone(c, t, 330, 0.16, 0.12, "square", 760)),
  land: play((c, t) => {
    tone(c, t, 150, 0.08, 0.18, "triangle", 70);
    burst(c, t, 0.05, 0.08, "lowpass", 900, 200);
  }),
  bounce: play((c, t) => {
    tone(c, t, 180, 0.35, 0.2, "sine", 900);
    tone(c, t + 0.04, 240, 0.3, 0.08, "triangle", 1200);
  }),
  splash: play((c, t) => {
    burst(c, t, 0.5, 0.35, "lowpass", 2600, 300);
    tone(c, t, 500, 0.25, 0.08, "sine", 120);
  }),
  correct: play((c, t) => {
    [659, 880, 1319].forEach((f, i) => tone(c, t + i * 0.09, f, 0.3, 0.14, "triangle"));
  }),
  wrong: play((c, t) => {
    tone(c, t, 220, 0.22, 0.14, "sawtooth", 180);
    tone(c, t + 0.2, 180, 0.35, 0.14, "sawtooth", 120);
  }),
  beep: play((c, t) => tone(c, t, 660, 0.14, 0.16, "square")),
  go: play((c, t) => tone(c, t, 1320, 0.35, 0.16, "square")),
  tick: play((c, t) => tone(c, t, 1100, 0.05, 0.08, "square")),
  checkpoint: play((c, t) => {
    [523, 659, 784, 1047].forEach((f, i) => tone(c, t + i * 0.08, f, 0.32, 0.14, "triangle"));
  }),
  timeout: play((c, t) => {
    [523, 440, 349].forEach((f, i) => tone(c, t + i * 0.13, f, 0.3, 0.13, "triangle"));
  }),
  win: play((c, t) => {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319, 1568];
    notes.forEach((f, i) => tone(c, t + i * 0.11, f, 0.4, 0.15, "triangle"));
    burst(c, t + 0.9, 0.6, 0.1, "highpass", 3000, 8000);
  }),
};
