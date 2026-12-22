/** Up to this many graphemes a prompt gets the full size. */
const FULL_SIZE_UNTIL = 4;
/** From this many graphemes on, a prompt is at the floor size. */
const MIN_SIZE_FROM = 40;

let segmenter: Intl.Segmenter | null = null;

/** User-perceived characters: "กล้วย" is 4 (ล้ is one cluster), not 5. */
export function graphemeCount(text: string): number {
  segmenter ??= new Intl.Segmenter("th", { granularity: "grapheme" });
  return Array.from(segmenter.segment(text)).length;
}

/**
 * Font size in `cqi` for a prompt shown on the game stage: the longer the
 * text, the smaller, stepping linearly between `max` and `min` so a single
 * word fills the card and a sentence still fits it.
 */
export function fitFontSize(text: string, opts: { max: number; min: number }): number {
  const { max, min } = opts;
  const n = graphemeCount(text.trim());
  if (n <= FULL_SIZE_UNTIL) return max;
  if (n >= MIN_SIZE_FROM) return min;
  const t = (n - FULL_SIZE_UNTIL) / (MIN_SIZE_FROM - FULL_SIZE_UNTIL);
  const size = max - (max - min) * t;
  return Math.min(max, Math.max(min, Math.round(size * 100) / 100));
}

/** The most graphemes that still fit a prompt card at the floor size. */
const LONG_FROM = 60;

/** A question this long needs a taller card as well as smaller text. */
export const isLongPrompt = (text: string): boolean => graphemeCount(text.trim()) > LONG_FROM;

/**
 * `fitFontSize` for a question of up to 300 characters. Past the floor size
 * the text keeps shrinking so the area it covers stays the same.
 */
export function fitPromptSize(text: string, opts: { max: number; min: number }): number {
  const n = graphemeCount(text.trim());
  if (n <= LONG_FROM) return fitFontSize(text, opts);
  return Math.round(opts.min * Math.sqrt(LONG_FROM / n) * 100) / 100;
}
