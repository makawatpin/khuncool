import { describe, expect, it } from "vitest";
import { fitFontSize, fitPromptSize, graphemeCount, isLongPrompt } from "./fitText";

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

describe("fitPromptSize", () => {
  const opts = { max: 11, min: 4 };

  it("is the plain fit for a prompt that fits at the floor size", () => {
    for (const n of [1, 20, 60]) expect(fitPromptSize("x".repeat(n), opts)).toBe(fitFontSize("x".repeat(n), opts));
    expect(isLongPrompt("x".repeat(60))).toBe(false);
  });

  it("keeps a long prompt inside the area a 60-character one takes", () => {
    for (const n of [61, 160, 300]) {
      const size = fitPromptSize("x".repeat(n), opts);
      expect(isLongPrompt("x".repeat(n))).toBe(true);
      expect(n * size ** 2).toBeLessThanOrEqual(60 * 4 ** 2 * 1.01);
      expect(size).toBeGreaterThan(1.7);
    }
  });
});

describe("fitPromptSize on a card of known width", () => {
  const card = { max: 11, min: 4.2, line: 85 };

  it("keeps a short question on one line, where two would not fit", () => {
    for (const n of [16, 20, 24, 30]) {
      const size = fitPromptSize("x".repeat(n), card);
      expect(n * size * 0.6).toBeLessThanOrEqual(85.5);
      expect(size).toBeGreaterThanOrEqual(card.min);
    }
  });

  it("leaves a single word at full size", () => {
    expect(fitPromptSize("cat", card)).toBe(11);
  });
});
