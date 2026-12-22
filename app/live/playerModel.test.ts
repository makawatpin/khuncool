import { describe, expect, it } from "vitest";
import type { PlayerView } from "@/lib/live/views";
import { joinError, screenFor } from "./playerModel";

const view = (over: Partial<PlayerView>): PlayerView => ({
  serverNow: 0, startedAt: null, deadline: null, game: "quiz", phase: "lobby", version: 1, playNo: 1, roomTopic: "t",
  me: { id: "p", seat: 1, score: 0, rank: null }, question: null, matching: null, ...over,
});
const question = (picked: number | null) => ({ index: 0, total: 5, choiceCount: 4, picked, result: null });
const board = (found: number) => ({
  rounds: [], total: 2, matched: Array.from({ length: found }, (_, i): [string, string] => [`l${i}`, `r${i}`]),
});

describe("which screen a phone shows", () => {
  it("asks to join when there is no room yet", () => expect(screenFor(null, null)).toBe("join"));
  it("follows the room's phase", () => {
    expect(screenFor(view({}), null)).toBe("waiting");
    expect(screenFor(view({ phase: "question", question: question(null) }), null)).toBe("question");
    expect(screenFor(view({ phase: "question", question: question(0) }), null)).toBe("sent");
    expect(screenFor(view({ phase: "reveal", question: question(0) }), null)).toBe("reveal");
    expect(screenFor(view({ phase: "finished" }), null)).toBe("finished");
  });
  it("tells a finished board from one still being played", () => {
    expect(screenFor(view({ game: "matching", phase: "playing", matching: board(1) }), null)).toBe("matching");
    expect(screenFor(view({ game: "matching", phase: "playing", matching: board(2) }), null)).toBe("board-done");
  });
  it("puts a closed room or a removal before anything still on screen", () => {
    expect(screenFor(view({ phase: "question", question: question(null) }), "closed")).toBe("closed");
    expect(screenFor(view({}), "removed")).toBe("removed");
    expect(screenFor(null, "closed")).toBe("closed");
  });
  it("keeps playing through a lost connection", () => expect(screenFor(view({}), "offline")).toBe("waiting"));
});

it.each([
  ["closed", "ห้องนี้ยังไม่เปิดหรือปิดแล้ว ถามครูเพื่อขอรหัสใหม่"],
  ["locked", "ครูล็อกห้องแล้ว"],
  ["full", "ห้องเต็มแล้ว"],
  ["finished", "เกมนี้จบแล้ว รอครูเปิดรอบใหม่"],
])("explains %s", (code, text) => expect(joinError(code)).toBe(text));
it("has words for anything else", () => expect(joinError("whatever")).toBe("เข้าห้องไม่สำเร็จ ลองอีกครั้ง"));
