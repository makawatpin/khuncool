import { describe, expect, it } from "vitest";
import { TAG_H, TAG_W, layoutTags } from "./tags";

const overlap = (a: [number, number], b: [number, number]) => Math.abs(a[0] - b[0]) < TAG_W && Math.abs(a[1] - b[1]) < TAG_H;

describe("layoutTags", () => {
  it("puts a lone tag straight above its pin", () => {
    expect(layoutTags([[200, 200]])).toEqual([[200, 200 - 46 - TAG_H / 2 - 2]]);
  });
  it("never lets two tags overlap", () => {
    const pins: [number, number][] = [[290, 470], [300, 500], [200, 470], [295, 480], [310, 465], [400, 450]];
    const tags = layoutTags(pins);
    for (let i = 0; i < tags.length; i++) for (let j = i + 1; j < tags.length; j++) expect(overlap(tags[i], tags[j]), `${i}/${j}`).toBe(false);
  });
  it("flips a tag below its pin rather than off the top edge", () => {
    const [[, y]] = layoutTags([[100, 30]]);
    expect(y).toBeGreaterThan(30);
  });
});
