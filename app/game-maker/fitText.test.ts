import { describe, expect, it } from "vitest";
import { fitFontSize, graphemeCount } from "./fitText";

const opts = { max: 10, min: 3 };

describe("graphemeCount", () => {
  it("counts Thai clusters, not code points", () => {
    expect("กล้วย".length).toBe(5);
    expect(graphemeCount("กล้วย")).toBe(4);
  });
});

describe("fitFontSize", () => {
  it("gives a short word the max size", () => {
    expect(fitFontSize("cat", opts)).toBe(10);
  });

  it("gives a 120-character string the min size", () => {
    expect(fitFontSize("x".repeat(120), opts)).toBe(3);
  });

  it("steps down as text grows and never leaves [min, max]", () => {
    let previous = Infinity;
    for (let n = 0; n <= 200; n++) {
      const size = fitFontSize("a".repeat(n), opts);
      expect(size).toBeGreaterThanOrEqual(opts.min);
      expect(size).toBeLessThanOrEqual(opts.max);
      expect(size).toBeLessThanOrEqual(previous);
      previous = size;
    }
  });

  it("sizes Thai by graphemes", () => {
    expect(fitFontSize("กล้วย", opts)).toBe(fitFontSize("abcd", opts));
    expect(fitFontSize("กล้วย", opts)).not.toBe(fitFontSize("abcde", opts));
  });

  it("ignores surrounding whitespace", () => {
    expect(fitFontSize("  cat  ", opts)).toBe(fitFontSize("cat", opts));
  });
});
