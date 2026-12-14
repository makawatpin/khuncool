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

  it("splits on the first separator only", () => {
    expect(parsePaste("a|b|c").items).toEqual([{ a: "a", b: "b|c" }]);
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
