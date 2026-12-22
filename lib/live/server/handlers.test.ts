import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MatchRow, PlayerRow, RoomRow } from "../views";
import * as h from "./handlers";
import type { LiveDeps, LiveStore } from "./handlers";

const PLAYER = "11111111-1111-4111-8111-111111111111";
const ROOM = "22222222-2222-4222-8222-222222222222";
const ATTEMPT = "33333333-3333-4333-8333-333333333333";
const NOW = Date.parse("2026-12-22T03:00:00.000Z");

const room = (over: Partial<RoomRow> = {}): RoomRow => ({
  id: ROOM, code: "123456", title: "สัตว์", game: "quiz", phase: "lobby", locked: false,
  content: { game: "quiz", questions: [{ prompt: "dog", choices: ["หมา", "แมว"], correctIndex: 0 }] },
  settings: { count: 5, seconds: 20 }, question_index: 0, started_at: null, deadline: null,
  room_topic: "T-room", host_topic: "T-host", play_no: 1, version: 3, ...over,
});
const race = () =>
  room({
    game: "matching", phase: "playing",
    content: {
      game: "matching",
      rounds: [
        [{ left: "l1", right: "r1", a: "dog", b: "หมา" }, { left: "l2", right: "r2", a: "cat", b: "แมว" }],
        [{ left: "l3", right: "r3", a: "bird", b: "นก" }],
      ],
    },
  });
const player: PlayerRow = { id: PLAYER, seat: 1, score: 0, finished_at: null, last_seen_at: new Date(NOW).toISOString(), removed: false };

let sent: { topic: string; event: string; payload: Record<string, unknown> }[];
let calls: { name: string; args: unknown }[];
let current: RoomRow;

function deps(over: Partial<LiveStore> = {}, more: Partial<LiveDeps> = {}): LiveDeps {
  const log = <A, R>(name: string, result: R) => async (args: A) => {
    calls.push({ name, args });
    return result;
  };
  const store: LiveStore = {
    usedSeats: async () => 100,
    open: log("open", { room_id: ROOM }),
    command: log("command", { version: 4, phase: "question" }),
    touchHost: async () => current,
    join: log("join", { player_id: PLAYER, seat: 1, room_id: ROOM, room_topic: "T-room", host_topic: "T-host" }),
    player: async (args) => {
      calls.push({ name: "player", args });
      return { room: current, player };
    },
    answer: log("answer", { ok: true, host_topic: "T-host" }),
    look: async (args) => {
      calls.push({ name: "look", args });
      return { room: current, player, players: [player], answers: [], matches: [] as MatchRow[] };
    },
    match: log("match", { correct: true, score: 100, done: false, host_topic: "T-host" }),
    rows: async () => ({ players: [player], answers: [], matches: [] as MatchRow[] }),
    ...over,
  };
  return {
    store,
    broadcast: async (topic, event, payload) => void sent.push({ topic, event, payload }),
    userIdFor: async (token) => (token === "teacher" ? "owner" : null),
    now: () => NOW,
    rng: Math.random,
    ...more,
  };
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://x/api", { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });
const teacher = { authorization: "Bearer teacher" };
const phone = { "x-live-player": PLAYER, "x-live-token": "t0ken" };
const openBody = {
  game: "quiz", title: "สัตว์", seats: 35, replace: false, settings: { count: 5, seconds: 20 },
  items: [{ a: "dog", b: "หมา" }, { a: "cat", b: "แมว" }],
};

beforeEach(() => {
  sent = [];
  calls = [];
  current = room();
});
afterEach(() => vi.restoreAllMocks());

describe("who may ask", () => {
  it("refuses teacher requests without a valid sign-in", async () => {
    const get = new Request("http://x/api");
    const results = await Promise.all([
      h.getCapacity(get, deps()),
      h.getRoom(get, deps()),
      h.openRoom(post(openBody), deps()),
      h.commandRoom(post({ roomId: ROOM, version: 1, command: "start" }, { authorization: "Bearer other" }), deps()),
    ]);
    expect(results.map((r) => r.status)).toEqual([401, 401, 401, 401]);
    expect(calls).toEqual([]);
  });
  it.each([{}, { "x-live-player": "not-a-uuid", "x-live-token": "t" }, { "x-live-player": PLAYER }])(
    "refuses a phone with headers %o", async (headers) => {
      expect((await h.getState(new Request("http://x", { headers: headers as Record<string, string> }), deps())).status).toBe(401);
      expect(calls).toEqual([]);
    },
  );
  it("answers 400 to a body that is not JSON", async () => {
    const results = await Promise.all([
      h.openRoom(post("{", teacher), deps()),
      h.commandRoom(post("{", teacher), deps()),
      h.join(post("{"), deps()),
      h.answer(post("{", phone), deps()),
      h.match(post("{", phone), deps()),
      h.rename(post("{", phone), deps()),
    ]);
    expect(results.map((r) => r.status)).toEqual([400, 400, 400, 400, 400, 400]);
  });
});

describe("capacity", () => {
  it("reports the badge for the seats asked", async () => {
    const r = await h.getCapacity(new Request("http://x/api?seats=35", { headers: teacher }), deps());
    expect(r).toEqual({ status: 200, body: { level: "free", left: 79 } });
  });
  it("refuses a seat count out of range", async () => {
    expect((await h.getCapacity(new Request("http://x/api?seats=99", { headers: teacher }), deps())).status).toBe(400);
  });
});

describe("opening a room", () => {
  it("makes a 6-digit code, unguessable topics and server-built questions", async () => {
    const r = await h.openRoom(post(openBody, teacher), deps());
    expect(r.status).toBe(200);
    const args = calls[0].args as Parameters<LiveStore["open"]>[0];
    expect(args.code).toMatch(/^\d{6}$/);
    expect(args.owner).toBe("owner");
    expect(args.roomTopic).not.toBe(args.hostTopic);
    expect(args.roomTopic.length).toBeGreaterThan(30);
    expect(args.content.game === "quiz" && args.content.questions).toHaveLength(2);
    expect(r.body).toMatchObject({ room: { roomId: ROOM, code: "123456" } });
  });
  it("tries another code when one is taken, up to 5 times", async () => {
    let n = 0;
    const open = async () => (++n < 3 ? { error: "code_taken" } : { room_id: ROOM });
    expect((await h.openRoom(post(openBody, teacher), deps({ open }))).status).toBe(200);
    expect(n).toBe(3);
    n = -10;
    expect((await h.openRoom(post(openBody, teacher), deps({ open }))).status).toBe(500);
    expect(n).toBe(-5);
  });
  it("passes on that there is no space, with the seats left", async () => {
    const open = async () => ({ error: "no_space", left: 12 });
    expect(await h.openRoom(post(openBody, teacher), deps({ open }))).toEqual({ status: 409, body: { error: "no_space", left: 12 } });
  });
  it("refuses a set that is too small, without opening", async () => {
    const r = await h.openRoom(post({ ...openBody, items: [{ a: "dog", b: "หมา" }] }, teacher), deps());
    expect(r).toEqual({ status: 400, body: { error: "too_few" } });
    expect(calls).toEqual([]);
  });
});

describe("teacher commands", () => {
  const command = (body: Record<string, unknown>, d = deps()) => h.commandRoom(post({ roomId: ROOM, version: 3, ...body }, teacher), d);

  it("tells the phones and returns the new room", async () => {
    const r = await command({ command: "start" });
    expect(calls[0].args).toMatchObject({ owner: "owner", room: ROOM, version: 3, command: "start", player: null });
    expect(sent).toEqual([{ topic: "T-room", event: "changed", payload: {} }]);
    expect(r.body).toMatchObject({ room: { roomId: ROOM } });
  });
  it("tells the phones when the room closes, though it can no longer be looked up", async () => {
    let looks = 0;
    const r = await command({ command: "close" }, deps({ touchHost: async () => (looks++ === 0 ? room() : null) }));
    expect(r).toEqual({ status: 200, body: { room: null } });
    expect(sent.map((s) => s.topic)).toEqual(["T-room"]);
  });
  it("tells the phones once more when the first message fails", async () => {
    let tries = 0;
    const broadcast: LiveDeps["broadcast"] = async (topic, event, payload) => {
      if (++tries === 1) throw new Error("timeout");
      sent.push({ topic, event, payload });
    };
    expect((await command({ command: "start" }, deps({}, { broadcast }))).status).toBe(200);
    expect(sent).toEqual([{ topic: "T-room", event: "changed", payload: {} }]);
  });
  it("answers 409 to an outdated screen and tells no one", async () => {
    const r = await command({ command: "next" }, deps({ command: async () => ({ error: "stale" }) }));
    expect(r).toEqual({ status: 409, body: { error: "stale" } });
    expect(sent).toEqual([]);
  });
  it("asks the phones for names without changing the room", async () => {
    expect((await command({ command: "request-names" })).status).toBe(200);
    expect(calls).toEqual([]);
    expect(sent).toEqual([{ topic: "T-room", event: "names-please", payload: {} }]);
  });
  it("refuses a player id that is not one", async () => {
    expect((await command({ command: "kick", playerId: "x" })).status).toBe(400);
  });
});

describe("joining", () => {
  it("sends the name to the teacher only, and stores neither name nor token", async () => {
    const r = await h.join(post({ code: "123456", name: " น้องฟ้า " }), deps());
    expect(sent).toEqual([{ topic: "T-host", event: "name", payload: { playerId: PLAYER, name: "น้องฟ้า" } }]);
    const { token } = r.body as { token: string };
    const stored = JSON.stringify(calls);
    expect(stored).not.toContain("น้องฟ้า");
    expect(stored).not.toContain(token);
    expect((calls[0].args as { tokenHash: string }).tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(r.body).toMatchObject({ playerId: PLAYER, state: { phase: "lobby", me: { seat: 1 } } });
    expect(JSON.stringify(r.body)).not.toContain("T-host");
  });
  it("still works when the message cannot be sent, and logs no name", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const d = deps({}, { broadcast: async () => { throw new Error("realtime down"); } });
    expect((await h.join(post({ code: "123456", name: "น้องฟ้า" }), d)).status).toBe(200);
    expect((await h.answer(post({ question: 0, choice: 0 }, phone), d)).status).toBe(200);
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain("น้องฟ้า");
  });
  it.each([["closed", 410], ["locked", 403], ["full", 409], ["finished", 409]])("maps %s to %i", async (error, status) => {
    expect(await h.join(post({ code: "123456", name: "a" }), deps({ join: async () => ({ error }) }))).toEqual({ status, body: { error } });
  });
  it.each([{ code: "12345", name: "a" }, { code: 123456, name: "a" }, { code: "123456", name: "  " }])("refuses %o", async (body) => {
    expect((await h.join(post(body), deps())).status).toBe(400);
    expect(calls).toEqual([]);
  });
});

describe("playing", () => {
  it("says only that an answer arrived, and tells the teacher", async () => {
    const r = await h.answer(post({ question: 0, choice: 1 }, phone), deps());
    expect(r).toEqual({ status: 200, body: { ok: true } });
    expect(sent).toEqual([{ topic: "T-host", event: "changed", payload: {} }]);
  });
  it("passes a tap on in one call, with the token hashed", async () => {
    const r = await h.match(post({ playNo: 1, attempt: ATTEMPT, left: "l1", right: "r1" }, phone), deps());
    expect(r.status).toBe(200);
    expect(calls).toEqual([
      { name: "match", args: { player: PLAYER, tokenHash: expect.stringMatching(/^[0-9a-f]{64}$/), playNo: 1, attempt: ATTEMPT, left: "l1", right: "r1" } },
    ]);
  });
  it("answers 400 to cards that do not belong together at all", async () => {
    const r = await h.match(post({ playNo: 1, attempt: ATTEMPT, left: "l1", right: "r3" }, phone), deps({ match: async () => ({ error: "invalid" }) }));
    expect(r.status).toBe(400);
  });
  it("reads a phone's screen in one call", async () => {
    const r = await h.getState(new Request("http://x/api", { headers: phone }), deps());
    expect(r.status).toBe(200);
    expect(calls.map((c) => c.name)).toEqual(["look"]);
  });
  it("tells the teacher about a finished board, not about every pair", async () => {
    current = race();
    const body = { playNo: 1, attempt: ATTEMPT, left: "l1", right: "r1" };
    expect((await h.match(post(body, phone), deps())).body).toEqual({ correct: true, score: 100, done: false });
    expect(sent).toEqual([]);
    await h.match(post(body, phone), deps({ match: async () => ({ correct: true, score: 300, done: true, host_topic: "T-host" }) }));
    expect(sent).toHaveLength(1);
  });
  it("sends a name again on request, to the teacher only", async () => {
    expect((await h.rename(post({ name: "ฟ้า" }, phone), deps())).status).toBe(200);
    expect(sent).toEqual([{ topic: "T-host", event: "name", payload: { playerId: PLAYER, name: "ฟ้า" } }]);
  });
  it.each([["removed", 403], ["bad_token", 401], ["closed", 410]])("maps %s to %i", async (error, status) => {
    const d = deps({ look: async () => ({ error }) });
    expect((await h.getState(new Request("http://x", { headers: phone }), d)).status).toBe(status);
  });
});
