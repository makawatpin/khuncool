/*
 * Where the reveal's score tags go. Teams often pin close together, so each
 * tag starts just above its pin and climbs past any tag already placed; a
 * tag that would leave the top of the map flips below its pin instead.
 * Returns tag centres in pixels, in the order of the pins given.
 */
export const TAG_W = 150;
export const TAG_H = 30;
const LIFT = 46; // pin height
const GAP = 2;

export function layoutTags(pins: [number, number][]): [number, number][] {
  const out: [number, number][] = new Array(pins.length);
  const placed: [number, number][] = [];
  const hits = (c: [number, number]) => placed.some((p) => Math.abs(p[0] - c[0]) < TAG_W && Math.abs(p[1] - c[1]) < TAG_H);
  const order = pins.map((_, i) => i).sort((a, b) => pins[b][1] - pins[a][1]);
  for (const i of order) {
    const [x, y] = pins[i];
    const above = y - LIFT - TAG_H / 2 - GAP;
    let c: [number, number] = [x, above];
    while (hits(c) && c[1] - TAG_H >= TAG_H / 2) c = [x, c[1] - TAG_H - GAP];
    if (hits(c) || c[1] < TAG_H / 2) {
      c = [x, y + TAG_H / 2 + 8];
      while (hits(c)) c = [x, c[1] + TAG_H + GAP];
    }
    placed.push(c);
    out[i] = c;
  }
  return out;
}
