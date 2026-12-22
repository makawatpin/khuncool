import { describe, expect, it } from "vitest";
import { parsePaste } from "./parsePaste";

describe("parsePaste", () => {
  it("splits tab-separated lines", () => {
    const result = parsePaste("apple\tแอปเปิล\nbanana\tกล้วย");
    expect(result.items).toEqual([
      { a: "apple", b: "แอปเปิล" },
      { a: "banana", b: "กล้วย" },
    ]);
    expect(result.skipped).toEqual([]);
  });

  it("splits on ' = ' and only on spaced ' - '", () => {
    expect(parsePaste("2 x 3 = 6").items).toEqual([{ a: "2 x 3", b: "6" }]);
    expect(parsePaste("well-known - รู้จักดี").items).toEqual([
      { a: "well-known", b: "รู้จักดี" },
    ]);
  });

  it("a third column becomes wrong; anything after it stays in wrong", () => {
    expect(parsePaste("a|b|c").items).toEqual([{ a: "a", b: "b", wrong: "c" }]);
    expect(parsePaste("a|b|c|d").items).toEqual([{ a: "a", b: "b", wrong: "c|d" }]);
  });

  it("prefers tab over pipe over ' = ' over ' - '", () => {
    expect(parsePaste("a|b\tc").items).toEqual([{ a: "a|b", b: "c" }]);
    expect(parsePaste("a = b|c").items).toEqual([{ a: "a = b", b: "c" }]);
    expect(parsePaste("a - b = c").items).toEqual([{ a: "a - b", b: "c" }]);
  });

  it("ignores blank lines, reports bad lines, strips CR", () => {
    const result = parsePaste("apple\t\n\nnothing here\r\ncat\tแมว\r\n");
    expect(result.items).toEqual([{ a: "cat", b: "แมว" }]);
    expect(result.skipped).toEqual([1, 3]);
  });
});

describe("parsePaste wrong column", () => {
  it("reads a third column as wrong", () => {
    expect(parsePaste("6×7 | 42 | 48").items).toEqual([{ a: "6×7", b: "42", wrong: "48" }]);
    expect(parsePaste("cat\tแมว\tหมา").items[0].wrong).toBe("หมา");
  });

  it("two columns still give no wrong", () => {
    expect(parsePaste("a = b").items).toEqual([{ a: "a", b: "b" }]);
  });
});
