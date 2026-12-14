import { describe, expect, it } from "vitest";
import { insertPasted } from "./insertPasted";
import { MAX_SIDE_LENGTH } from "./storage";

const row = (i: number) => ({ id: `r${i}`, a: `a${i}`, b: `b${i}` });
const pasted = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, a: `pa${i}`, b: `pb${i}` }));

describe("insertPasted", () => {
  it("never deletes existing rows when the paste overflows the cap", () => {
    const rows = Array.from({ length: 150 }, (_, i) => row(i));
    const out = insertPasted(rows, 10, pasted(100));
    expect(out.rows).toHaveLength(200);
    expect(out.added).toBe(50);
    expect(out.dropped).toBe(50);
    expect(out.rows.filter((r) => r.id.startsWith("r")).map((r) => r.id)).toEqual(rows.map((r) => r.id));
    expect(out.rows[10].id).toBe("p0");
  });
  it("drops blank filler rows and inserts at the position", () => {
    const rows = [row(0), { id: "x", a: "", b: "" }, row(1)];
    const out = insertPasted(rows, 1, pasted(2));
    expect(out.rows.map((r) => r.id)).toEqual(["r0", "p0", "p1", "r1"]);
    expect(out.dropped).toBe(0);
  });
  it("appends when index is -1 and truncates long sides", () => {
    const long = [{ id: "p", a: "x".repeat(300), b: "y" }];
    const out = insertPasted([row(0)], -1, long);
    expect(out.rows[1].a).toHaveLength(MAX_SIDE_LENGTH);
  });
});
