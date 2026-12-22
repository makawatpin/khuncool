import { describe, expect, it } from "vitest";
import { parseSetsView, setsViewToSearch, type SetsView } from "./setsView";

const parse = (search: string) => parseSetsView(new URLSearchParams(search));

describe("question-set page address", () => {
  it.each<SetsView>([
    { kind: "list" },
    { kind: "new", then: null },
    { kind: "new", then: "matching" },
    { kind: "edit", setId: "set_1", then: null },
    { kind: "edit", setId: "a&b=c", then: "quiz" },
  ])("round-trips %o", (view) => {
    expect(parse(setsViewToSearch(view))).toEqual(view);
  });
  it("matches the links other pages use", () => {
    expect(setsViewToSearch({ kind: "new", then: "matching" })).toBe("?new=1&then=matching");
    expect(setsViewToSearch({ kind: "edit", setId: "set_1", then: null })).toBe("?set=set_1");
    expect(setsViewToSearch({ kind: "list" })).toBe("");
  });
  it("ignores a game it does not know", () => {
    expect(parse("?new=1&then=duck")).toEqual({ kind: "new", then: null });
  });
});
