import { describe, expect, it } from "vitest";
import { findBacklog } from "./backlog";
import type { CheckState } from "./days";

const KINDS = ["attendance", "toothbrushing", "milk"] as const;

function state(days: CheckState["days"], holidays: string[] = []): CheckState {
  return { students: ["ก", "ข"], room: "ป.5/2", days, holidays };
}
const full = { ก: "present", ข: "present" };

// Friday 2026-12-04; the week before runs Mon 30 Nov – Thu 3 Dec.
const FRI = "2026-12-04";

describe("findBacklog", () => {
  it("lists blank and half-done school days before the current one, newest first", () => {
    const attendance = state({
      "2026-11-30": full,
      "2026-12-01": full,
      "2026-12-02": { ก: "present" },
      // 3 Dec left blank
    });
    const out = findBacklog({ attendance }, KINDS, FRI);
    expect(out).toEqual([
      { date: "2026-12-03", entries: [{ kind: "attendance", done: 0, total: 2 }] },
      { date: "2026-12-02", entries: [{ kind: "attendance", done: 1, total: 2 }] },
    ]);
  });

  it("ignores days before a record was first used", () => {
    const milk = state({ "2026-12-02": full, "2026-12-03": full });
    expect(findBacklog({ milk }, KINDS, FRI)).toEqual([]);
  });

  it("skips a day any record marks as a holiday", () => {
    const attendance = state({ "2026-11-30": full }, ["2026-12-01"]);
    const milk = state({ "2026-11-30": full });
    const out = findBacklog({ attendance, milk }, KINDS, FRI);
    expect(out.map((d) => d.date)).toEqual(["2026-12-03", "2026-12-02"]);
    expect(out[0].entries.map((e) => e.kind)).toEqual(["attendance", "milk"]);
  });

  it("leaves out records not used in the last two weeks", () => {
    const toothbrushing = state({ "2026-10-01": full });
    expect(findBacklog({ toothbrushing }, KINDS, FRI)).toEqual([]);
  });

  it("does not flag earlier days for a student added later", () => {
    const attendance: CheckState = {
      students: ["ก", "ข", "ใหม่"],
      room: "ป.5/2",
      holidays: [],
      days: {
        "2026-11-30": full,
        "2026-12-01": full,
        "2026-12-02": { ...full, ใหม่: "present" },
        "2026-12-03": { ก: "present", ใหม่: "present" },
      },
    };
    expect(findBacklog({ attendance }, KINDS, FRI)).toEqual([
      { date: "2026-12-03", entries: [{ kind: "attendance", done: 2, total: 3 }] },
    ]);
  });

  it("does not look at the current day itself", () => {
    const attendance = state({ "2026-12-03": full, "2026-12-02": full, "2026-12-01": full, "2026-11-30": full });
    expect(findBacklog({ attendance }, KINDS, FRI)).toEqual([]);
  });
});
