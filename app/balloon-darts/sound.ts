/*
 * Fair sounds made on the spot with Web Audio, so the game ships no audio
 * files: a whoosh as the dart leaves, a rubbery pop, a wooden thunk when a
 * dart sticks in the board, and a little bell run for the gold balloon.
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
  const len = Math.floor(c.sampleRate * 0.6);
  noiseBuf = c.createBuffer(1, len, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function burst(c: AudioContext, opts: { at: number; dur: number; gain: number; type: BiquadFilterType; f0: number; f1: number; q?: number }) {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const filter = c.createBiquadFilter();
  filter.type = opts.type;
  filter.Q.value = opts.q ?? 1;
  filter.frequency.setValueAtTime(opts.f0, opts.at);
  filter.frequency.exponentialRampToValueAtTime(opts.f1, opts.at + opts.dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, opts.at);
  g.gain.exponentialRampToValueAtTime(opts.gain, opts.at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, opts.at + opts.dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(opts.at);
  src.stop(opts.at + opts.dur + 0.02);
}

function tone(c: AudioContext, at: number, freq: number, dur: number, gain: number, type: OscillatorType = "sine", endFreq?: number) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

export const sfx = {
  /** Call from the first pointerdown so browsers allow audio later. */
  unlock() {
    audio();
  },
  whoosh(power: number) {
    const c = audio();
    if (!c) return;
    const dur = Math.max(0.18, 0.42 - power * 0.06);
    burst(c, { at: c.currentTime, dur, gain: 0.25, type: "bandpass", f0: 700, f1: 2600, q: 1.4 });
  },
  pop(gold: boolean) {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    burst(c, { at: t, dur: 0.09, gain: 0.9, type: "highpass", f0: 1800, f1: 600 });
    tone(c, t, 180, 0.12, 0.5, "triangle", 60);
    const notes = gold ? [784, 988, 1175, 1568, 1976] : [880, 1319];
    notes.forEach((f, i) => tone(c, t + 0.08 + i * 0.07, f, 0.35, gold ? 0.16 : 0.1, "sine"));
  },
  thunk() {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    tone(c, t, 220, 0.14, 0.45, "triangle", 90);
    burst(c, { at: t, dur: 0.05, gain: 0.3, type: "lowpass", f0: 1500, f1: 300 });
  },
  miss() {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    tone(c, t, 392, 0.18, 0.12, "sine", 330);
    tone(c, t + 0.16, 330, 0.3, 0.12, "sine", 262);
  },
};
