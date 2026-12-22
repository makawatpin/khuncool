import { describe, expect, it } from "vitest";
import type { HostPlayer, HostView } from "@/lib/live/views";
import { autoCommand } from "./autoAdvance";

const DEADLINE = 1_000_000;
const p = (over: Partial<HostPlayer>): HostPlayer => ({ id: "p", seat: 1, score: 0, online: true, rank: 1, progress: 0, answeredNow: false, ...over });
const room = (players: HostPlayer[], over: Partial<HostView> = {}): HostView => ({
  serverNow: 0, startedAt: DEADLINE - 20_000, deadline: DEADLINE, roomId: "r", code: "123456", title: "", game: "quiz", phase: "question",
  version: 1, playNo: 1, locked: false, roomTopic: "", hostTopic: "", players, question: null, matching: null, misses: [], ...over,
});
const race = (players: HostPlayer[], over: Partial<HostView> = {}) =>
  room(players, { game: "matching", phase: "playing", matching: { totalPairs: 8 }, ...over });
const EARLY = DEADLINE - 10_000;

describe("when the game moves on by itself", () => {
  it("waits for answers still on their way at the deadline", () => {
    expect(autoCommand(room([p({})]), DEADLINE + 1400)).toBeNull();
    expect(autoCommand(room([p({})]), DEADLINE + 1500)).toBe("reveal");
    expect(autoCommand(race([p({})]), DEADLINE + 1400)).toBeNull();
    expect(autoCommand(race([p({})]), DEADLINE + 1500)).toBe("finish");
  });
  it("reveals as soon as everyone online has answered", () => {
    expect(autoCommand(room([p({ answeredNow: true }), p({ id: "q" })]), EARLY)).toBeNull();
    expect(autoCommand(room([p({ answeredNow: true }), p({ id: "q", online: false })]), EARLY)).toBe("reveal");
  });
  it("finishes as soon as everyone online has found every pair", () => {
    expect(autoCommand(race([p({ progress: 8 }), p({ id: "q", progress: 7 })]), EARLY)).toBeNull();
    expect(autoCommand(race([p({ progress: 8 }), p({ id: "q", online: false })]), EARLY)).toBe("finish");
  });
  it("waits for the deadline when no one is online", () => {
    expect(autoCommand(room([]), EARLY)).toBeNull();
    expect(autoCommand(room([p({ online: false, answeredNow: true })]), EARLY)).toBeNull();
    expect(autoCommand(room([]), DEADLINE + 1500)).toBe("reveal");
  });
  it.each(["lobby", "reveal", "finished"] as const)("leaves the %s phase to the teacher", (phase) => {
    expect(autoCommand(room([p({ answeredNow: true })], { phase }), DEADLINE + 9999)).toBeNull();
  });
});
