import { describe, expect, it } from "vitest";
import { parseView, viewToSearch, type View } from "./view";

const parse = (query: string) => parseView(new URLSearchParams(query));

describe("view routing", () => {
  const views: View[] = [
    { kind: "home" },
    { kind: "new", template: "matching" },
    { kind: "pick", template: "matching" },
    { kind: "play", setId: "sample:fruits-en", template: "quiz" },
    { kind: "new", template: "anagram" },
    { kind: "edit", setId: "set_abc" },
    { kind: "play", setId: "set_abc", template: "quiz" },
    { kind: "play", setId: "set_abc", template: "flashcards" },
    { kind: "live", setId: "set_abc" },
  ];

  it.each(views)("round-trips %o", (view) => {
    expect(parse(viewToSearch(view))).toEqual(view);
  });

  it("uses the documented query shapes", () => {
    expect(viewToSearch({ kind: "home" })).toBe("");
    expect(viewToSearch({ kind: "new", template: "quiz" })).toBe("?new=quiz");
    expect(viewToSearch({ kind: "edit", setId: "x1" })).toBe("?set=x1");
    expect(viewToSearch({ kind: "play", setId: "x1", template: "matching" })).toBe(
      "?set=x1&play=matching",
    );
  });

  it("goes home for a game it does not know", () => {
    expect(parse("?pick=duck")).toEqual({ kind: "home" });
  });

  it("encodes set ids safely", () => {
    const view: View = { kind: "edit", setId: "a&b=c" };
    expect(parse(viewToSearch(view))).toEqual(view);
  });

  it("falls back to home for play without a set", () => {
    expect(parse("?play=matching")).toEqual({ kind: "home" });
  });

  it("falls back to home for an unknown template", () => {
    expect(parse("?new=banana")).toEqual({ kind: "home" });
  });

  it("opens the editor when play names an unknown template", () => {
    expect(parse("?set=x1&play=banana")).toEqual({ kind: "edit", setId: "x1" });
  });

  it("treats an empty query as home", () => {
    expect(parse("")).toEqual({ kind: "home" });
  });
});
