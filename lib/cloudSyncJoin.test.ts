import { describe, expect, it } from "vitest";
import { joinCopies } from "./cloudSyncJoin";

const day = (days: Record<string, unknown>, students = ["Ann", "Bee"], holidays: string[] = []) => ({ students, days, holidays });
const txn = (id: string, name: string, amt: number, type = "deposit") => ({ id, name, amt, type, ts: 1 });
const bank = (txns: ReturnType<typeof txn>[], balances: number[], students = ["Ann", "Bee"]) => ({ students, txns, balances });

describe("joinCopies: class records", () => {
  const base = day({ d1: { Ann: "present" } });

  it("keeps a deletion made on one device", () => {
    const theirs = day({ d1: { Ann: "present" }, d2: { Bee: "late" } });
    expect(joinCopies(base, day({}), theirs)).toEqual(day({ d2: { Bee: "late" } }));
  });

  it("joins two halves of the same new day", () => {
    const joined = joinCopies(base, day({ ...base.days, d2: { Ann: "late" } }), day({ ...base.days, d2: { Bee: "sick" } }));
    expect(joined).toEqual(day({ ...base.days, d2: { Ann: "late", Bee: "sick" } }));
  });

  it("gives up when one deleted what the other changed", () => {
    expect(joinCopies(base, day({}), day({ d1: { Ann: "late" } }))).toBeNull();
  });

  it("joins names and holidays added on both devices", () => {
    const joined = joinCopies(base, day(base.days, ["Ann", "Bee", "Cat"], ["h2"]), day(base.days, ["Ann", "Bee", "Dan"], ["h1"]));
    expect(joined).toEqual(day(base.days, ["Ann", "Bee", "Dan", "Cat"], ["h1", "h2"]));
  });

  it("gives up when a renamed student was marked under the old name elsewhere", () => {
    const renamed = day({ d1: { Anna: "present" } }, ["Anna", "Bee"]);
    const marked = day({ ...base.days, d2: { Ann: "late" } });
    expect(joinCopies(base, renamed, marked)).toBeNull();
    expect(joinCopies(base, marked, renamed)).toBeNull();
  });

  it("allows a removed student's history to grow, as the app keeps it", () => {
    const theirs = day({ ...base.days, d2: { Ann: "late", Bee: "late" } });
    expect(joinCopies(base, day(base.days, ["Bee"]), theirs)).toEqual(day(theirs.days, ["Bee"]));
  });

  it("gives up without a common starting copy", () => {
    expect(joinCopies(undefined, base, day({}))).toBeNull();
    expect(joinCopies(null, base, day({}))).toBeNull();
  });
});

describe("joinCopies: savings", () => {
  const base = bank([txn("a", "Ann", 10)], [10, 0]);

  it("gives up when two withdrawals would overdraw a student", () => {
    const mine = bank([...base.txns, txn("b", "Ann", 8, "withdraw")], [2, 0]);
    const theirs = bank([...base.txns, txn("c", "Ann", 8, "withdraw")], [2, 0]);
    expect(joinCopies(base, mine, theirs)).toBeNull();
  });

  it("gives up when money went to a student removed elsewhere", () => {
    const mine = bank(base.txns, [0], ["Bee"]);
    const theirs = bank([...base.txns, txn("b", "Ann", 5)], [15, 0]);
    expect(joinCopies(base, mine, theirs)).toBeNull();
  });

  it("gives up on old data whose history does not explain the balances", () => {
    const old = bank([], [50, 0]);
    // Each device turns the old 50 into its own opening line; both would make 100.
    const mine = bank([txn("m", "Ann", 50, "adjust")], [50, 0]);
    const theirs = bank([txn("t", "Ann", 50, "adjust")], [50, 0]);
    expect(joinCopies(old, mine, theirs)).toBeNull();
  });
});

describe("joinCopies: rosters and homeroom", () => {
  it("gives up when both changed one classroom's names", () => {
    const room = (...names: string[]) => ({ classrooms: [{ id: "r", updatedAt: names.length, students: names.map((name) => ({ id: `${names.length}-${name}`, name })) }] });
    expect(joinCopies(room("Ann"), room("Ann", "Bee"), room("Ann", "Cat", "Dan"))).toBeNull();
  });

  it("gives up when a topic deleted on one device was ticked on the other", () => {
    const hr = (topics: string[], checked: string[]) => ({ topics: topics.map((id) => ({ id })), sessions: [{ id: "s", checked }] });
    expect(joinCopies(hr(["k1", "k2"], []), hr(["k1"], []), hr(["k1", "k2"], ["k2"]))).toBeNull();
  });
});
