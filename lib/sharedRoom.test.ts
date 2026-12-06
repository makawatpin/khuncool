import { describe, expect, it } from "vitest";
import { shareRoom, sharedRoom } from "./sharedRoom";

function memory(init: Record<string, unknown> = {}) {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe("shareRoom", () => {
  it("writes the room into the other saved records and marks them unsynced", () => {
    const s = memory({
      khuncool_attendance_v1: { students: ["ก"], room: "ป.5/2" },
      khuncool_milk_v1: { students: ["ก"], room: "ป.5/2", days: {} },
    });
    shareRoom(" ป.6/1 ", "attendance", s);
    expect(JSON.parse(s.m.get("khuncool_milk_v1")!)).toEqual({ students: ["ก"], room: "ป.6/1", days: {} });
    expect(s.m.get("khuncool.__dirty.milk")).toBe("1");
    // The record being edited saves itself; records with no data are not created.
    expect(JSON.parse(s.m.get("khuncool_attendance_v1")!).room).toBe("ป.5/2");
    expect(s.m.has("khuncool_savings_v1")).toBe(false);
    expect(s.m.has("khuncool.__dirty.attendance")).toBe(false);
  });

  it("does nothing for a blank room or one already set", () => {
    const s = memory({ khuncool_milk_v1: { students: ["ก"], room: "ป.6/1" } });
    shareRoom("  ", "attendance", s);
    shareRoom("ป.6/1", "attendance", s);
    expect(s.m.has("khuncool.__dirty.milk")).toBe(false);
  });
});

describe("sharedRoom", () => {
  it("returns the most recently saved room of the other records", () => {
    const s = memory({
      khuncool_attendance_v1: { room: "ป.5/2", savedAt: 1 },
      khuncool_savings_v1: { room: "ป.6/1", savedAt: 5 },
      khuncool_milk_v1: { room: "ป.4/1", savedAt: 9 },
    });
    expect(sharedRoom("milk", s)).toBe("ป.6/1");
    expect(sharedRoom("toothbrushing", s)).toBe("ป.4/1");
  });

  it("returns null when no other record has a room", () => {
    expect(sharedRoom("milk", memory({ khuncool_milk_v1: { room: "ป.1/1" } }))).toBeNull();
  });
});
