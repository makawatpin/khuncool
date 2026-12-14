/** Flash cards: pure state transitions, no React, no DOM. */
export type FlashState = { order: string[]; index: number; flipped: boolean };

/** Fisher-Yates over a copy, driven by `rng` (0 <= rng() < 1). */
function shuffled(ids: readonly string[], rng: () => number): string[] {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function startFlash(itemIds: string[], rng: () => number): FlashState {
  return { order: shuffled(itemIds, rng), index: 0, flipped: false };
}

export function flip(s: FlashState): FlashState {
  return { ...s, flipped: !s.flipped };
}

export function isLast(s: FlashState): boolean {
  return s.index >= s.order.length - 1;
}

/** Next card, face up; stays put on the last card. */
export function next(s: FlashState): FlashState {
  return { ...s, index: isLast(s) ? s.index : s.index + 1, flipped: false };
}

/** Previous card, face up; stays put on the first card. */
export function prev(s: FlashState): FlashState {
  return { ...s, index: Math.max(0, s.index - 1), flipped: false };
}

/** Thai if any character is in the Thai block (U+0E00-U+0E7F), else English. */
export function detectLang(text: string): "en" | "th" {
  return /[\u0E00-\u0E7F]/.test(text) ? "th" : "en";
}
