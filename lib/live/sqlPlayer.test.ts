import { randomUUID } from "node:crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addPlayers, call, openLiveDb, roomRow, seedRoom } from "@/test/liveDb";

let db: PGlite;
beforeAll(async () => {
  db = await openLiveDb();
}, 60_000);
beforeEach(() => db.exec("begin"));
afterEach(() => db.exec("rollback"));

type Room = { owner: string; room: string; code: string };
type Player = { id: string; hash: string };

const command = async (r: Room, cmd: string, player: string | null = null) =>
  call(db, "kc_live_command($1,$2,$3,$4,$5)", [r.owner, r.room, (await roomRow(db, r.room)).version, cmd, player]);
const join = (code: string, hash = randomUUID()) => call(db, "kc_live_join($1,$2)", [code, hash]);
const enter = async (r: Room): Promise<Player> => {
  const hash = randomUUID();
  return { id: (await join(r.code, hash)).player_id as string, hash };
};
const look = (p: Player, hash = p.hash) => call(db, "kc_live_player($1,$2)", [p.id, hash]);
const answer = (p: Player, question: number, choice: number) => call(db, "kc_live_answer($1,$2,$3,$4)", [p.id, p.hash, question, choice]);
const match = (p: Player, left: string, right: string, correct: boolean, over: { attempt?: string; play?: number } = {}) =>
  call(db, "kc_live_match($1,$2,$3,$4,$5,$6,$7,$8)", [p.id, p.hash, over.play ?? 1, over.attempt ?? randomUUID(), left, right, correct, 2]);
const player = async (p: Player) =>
  (await db.query<{ score: number; finished_at: Date | null; last_seen_at: Date }>("select * from kc_live_players where id = $1", [p.id])).rows[0];
/** Makes the current question or race look as if it started `seconds` ago. */
const elapse = (r: Room, seconds: number) =>
  db.query("update kc_live_rooms set started_at = started_at - make_interval(secs => $2), deadline = deadline - make_interval(secs => $2) where id = $1", [r.room, seconds]);

async function quizRunning(): Promise<{ r: Room; p: Player }> {
  const r = await seedRoom(db);
  const p = await enter(r);
  await command(r, "start");
  return { r, p };
}
async function raceRunning(): Promise<{ r: Room; p: Player }> {
  const r = await seedRoom(db, { game: "matching" });
  const p = await enter(r);
  await command(r, "start");
  await elapse(r, 5);
  return { r, p };
}

describe("joining", () => {
  it("numbers seats in order and gives the room's topics", async () => {
    const r = await seedRoom(db);
    expect(await join(r.code)).toMatchObject({ seat: 1, room_id: r.room, room_topic: `room-${r.code}`, host_topic: `host-${r.code}` });
    expect((await join(r.code)).seat).toBe(2);
  });
  it("works in the middle of a game", async () => {
    const { r } = await quizRunning();
    expect((await join(r.code)).seat).toBe(2);
  });
  it("refuses an unknown code, a closed room and an abandoned one", async () => {
    expect(await join("000000")).toEqual({ error: "closed" });
    const r = await seedRoom(db);
    await db.query("update kc_live_rooms set host_seen_at = now() - interval '31 minutes' where id = $1", [r.room]);
    expect(await join(r.code)).toEqual({ error: "closed" });
    const other = await seedRoom(db);
    await command(other, "close");
    expect(await join(other.code)).toEqual({ error: "closed" });
  });
  it("refuses newcomers when locked or finished, but not those already in", async () => {
    const { r, p } = await quizRunning();
    await command(r, "lock");
    expect(await join(r.code)).toEqual({ error: "locked" });
    expect(await look(p)).toHaveProperty("player");
    await command(r, "unlock");
    await command(r, "finish");
    expect(await join(r.code)).toEqual({ error: "finished" });
    expect(await look(p)).toHaveProperty("player");
  });
  it("is full at 50 online, and has room again once someone leaves", async () => {
    const r = await seedRoom(db);
    const ids = await addPlayers(db, r.room, 50);
    expect(await join(r.code)).toEqual({ error: "full" });
    await db.query("update kc_live_players set last_seen_at = now() - interval '1 minute' where id = $1", [ids[0]]);
    expect((await join(r.code)).seat).toBe(51);
  });
});

describe("recognising a player", () => {
  it("returns their row and marks them online", async () => {
    const r = await seedRoom(db);
    const p = await enter(r);
    await db.query("update kc_live_players set last_seen_at = now() - interval '5 minutes', score = 250 where id = $1", [p.id]);
    expect(await look(p)).toMatchObject({ player: { id: p.id, score: 250 }, room: { id: r.room } });
    expect(await call(db, "kc_live_online_count($1)", [r.room])).toBe(1);
  });
  it("refuses a wrong token, a removed player and a closed room", async () => {
    const r = await seedRoom(db);
    const p = await enter(r);
    expect(await look(p, "wrong")).toEqual({ error: "bad_token" });
    await command(r, "kick", p.id);
    expect(await look(p)).toEqual({ error: "removed" });
    const q = await enter(r);
    await command(r, "close");
    expect(await look(q)).toEqual({ error: "closed" });
    expect(await answer(q, 0, 0)).toEqual({ error: "closed" });
  });
});

describe("answering", () => {
  it.each([
    ["at once", 0, 150],
    ["at half time", 10, 125],
    ["at the deadline", 20, 100],
    ["in the grace period", 21.4, 100],
  ])("gives a right answer %s its points", async (_name, seconds, points) => {
    const { r, p } = await quizRunning();
    await elapse(r, seconds);
    expect(await answer(p, 0, 0)).toEqual({ ok: true, host_topic: `host-${r.code}` });
    expect((await player(p)).score).toBe(points);
  });
  it("gives a wrong answer nothing", async () => {
    const { p } = await quizRunning();
    await answer(p, 0, 1);
    expect((await player(p)).score).toBe(0);
  });
  it("refuses an answer after the grace period", async () => {
    const { r, p } = await quizRunning();
    await elapse(r, 21.6);
    expect(await answer(p, 0, 0)).toEqual({ error: "late" });
  });
  it("keeps the first answer", async () => {
    const { p } = await quizRunning();
    await answer(p, 0, 1);
    expect(await answer(p, 0, 0)).toEqual({ error: "already" });
    expect((await player(p)).score).toBe(0);
  });
  it("refuses another question's index, a choice that is not there, and answers after the reveal", async () => {
    const { r, p } = await quizRunning();
    expect(await answer(p, 1, 0)).toEqual({ error: "bad_phase" });
    expect(await answer(p, 0, 9)).toEqual({ error: "bad_choice" });
    expect(await answer(p, 0, -1)).toEqual({ error: "bad_choice" });
    await command(r, "reveal");
    expect(await answer(p, 0, 0)).toEqual({ error: "bad_phase" });
  });
  it("can be answered again in a replay", async () => {
    const { r, p } = await quizRunning();
    await answer(p, 0, 0);
    for (const c of ["finish", "replay", "start"]) await command(r, c);
    expect(await answer(p, 0, 0)).toMatchObject({ ok: true });
    expect((await player(p)).score).toBe(150);
  });
});

describe("matching", () => {
  it("adds 100 for a pair and takes 20 for a miss", async () => {
    const { r, p } = await raceRunning();
    expect(await match(p, "l1", "r1", true)).toEqual({ correct: true, score: 100, done: false, host_topic: `host-${r.code}` });
    expect(await match(p, "l2", "r1", false)).toEqual({ error: "used" });
    expect(await match(p, "l2", "r2x", false)).toMatchObject({ correct: false, score: 80 });
  });
  it("never goes below 0", async () => {
    const { p } = await raceRunning();
    expect(await match(p, "l1", "r2", false)).toMatchObject({ score: 0 });
  });
  it("counts a tap sent twice once, with the same verdict", async () => {
    const { p } = await raceRunning();
    await match(p, "l1", "r1", true);
    const attempt = randomUUID();
    const first = await match(p, "l2", "r2x", false, { attempt });
    expect(first).toMatchObject({ correct: false, score: 80 });
    expect(await match(p, "l2", "r2x", false, { attempt })).toEqual(first);
    expect((await player(p)).score).toBe(80);
  });
  it("records when the last pair is found", async () => {
    const { p } = await raceRunning();
    await match(p, "l1", "r1", true);
    expect((await player(p)).finished_at).toBeNull();
    const attempt = randomUUID();
    expect(await match(p, "l2", "r2", true, { attempt })).toMatchObject({ score: 200, done: true });
    expect((await player(p)).finished_at).not.toBeNull();
    expect(await match(p, "l2", "r2", true, { attempt })).toMatchObject({ score: 200, done: true });
  });
  it("refuses taps before the start, after the grace period, and from an earlier play", async () => {
    const r = await seedRoom(db, { game: "matching" });
    const p = await enter(r);
    await command(r, "start");
    expect(await match(p, "l1", "r1", true)).toEqual({ error: "bad_phase" });
    await elapse(r, 5);
    expect(await match(p, "l1", "r1", true, { play: 2 })).toEqual({ error: "bad_phase" });
    await elapse(r, 120);
    expect(await match(p, "l1", "r1", true)).toEqual({ error: "late" });
  });
  it("starts with a clean board in a replay", async () => {
    const { r, p } = await raceRunning();
    await match(p, "l1", "r1", true);
    for (const c of ["finish", "replay", "start"]) await command(r, c);
    await elapse(r, 5);
    expect(await match(p, "l1", "r1", true, { play: 2 })).toMatchObject({ correct: true, score: 100, done: false });
  });
});

it("has no column that could hold a student's name", async () => {
  const { rows } = await db.query("select table_name, column_name from information_schema.columns where table_name like 'kc_live_%' and column_name like '%name%'");
  expect(rows).toEqual([]);
});

it("keeps the student functions from the public key", async () => {
  await db.exec("set local role anon");
  await expect(db.query("select kc_live_join('123456', 'x')")).rejects.toThrow(/permission denied/);
});

it("keeps the one-call functions from the public key", async () => {
  await db.exec("set local role anon");
  await expect(db.query("select kc_live_look(gen_random_uuid(), 'x')")).rejects.toThrow(/permission denied/);
});

describe("reading a room's rows", () => {
  type Rows = { players: { id: string }[]; answers: { player_id: string }[]; matches: { player_id: string }[] };
  const rows = (r: Room, play: number, only: string | null) => call<Rows>(db, "kc_live_rows($1,$2,$3)", [r.room, play, only]);

  it("gives the teacher everyone's answers of this play", async () => {
    const { r, p } = await quizRunning();
    const q = await enter(r);
    await answer(p, 0, 0);
    await answer(q, 0, 1);
    const all = await rows(r, 1, null);
    expect(all.players).toHaveLength(2);
    expect(all.answers.map((a) => a.player_id).sort()).toEqual([p.id, q.id].sort());
    expect(all.matches).toEqual([]);
    expect((await rows(r, 2, null)).answers).toEqual([]);
  });
  it("gives a student only their own answers, and never a token", async () => {
    const { r, p } = await quizRunning();
    const q = await enter(r);
    await answer(p, 0, 0);
    await answer(q, 0, 1);
    const own = await rows(r, 1, p.id);
    expect(own.players).toHaveLength(2);
    expect(own.answers.map((a) => a.player_id)).toEqual([p.id]);
    expect(JSON.stringify(own)).not.toContain("token");
  });
});

describe("one call per phone request", () => {
  const see = (p: Player, hash = p.hash) => call(db, "kc_live_look($1,$2)", [p.id, hash]);
  const tap = (p: Player, left: string, right: string, attempt = randomUUID(), hash = p.hash) =>
    call(db, "kc_live_tap($1,$2,$3,$4,$5,$6)", [p.id, hash, 1, attempt, left, right]);

  it("looks up the player and the rows together", async () => {
    const { r, p } = await quizRunning();
    const q = await enter(r);
    await answer(p, 0, 0);
    await answer(q, 0, 1);
    const seen = await see(p);
    const who = await look(p);
    expect(seen.room).toEqual(who.room);
    expect((seen.player as { id: string }).id).toBe(p.id);
    expect(seen.players).toHaveLength(2);
    expect((seen.answers as { player_id: string }[]).map((a) => a.player_id)).toEqual([p.id]);
    expect(seen.matches).toEqual([]);
  });
  it("passes on why a player may not look", async () => {
    const { r, p } = await quizRunning();
    expect(await see(p, "wrong")).toEqual({ error: "bad_token" });
    await command(r, "close");
    expect(await see(p)).toEqual({ error: "closed" });
  });
  it("judges a tap by the pair's accepted cards", async () => {
    const { p } = await raceRunning();
    expect(await tap(p, "l1", "r2")).toMatchObject({ correct: false, score: 0 });
    expect(await tap(p, "l1", "r1")).toMatchObject({ correct: true, score: 100, done: false });
    expect(await tap(p, "l2", "r2")).toMatchObject({ correct: true, score: 200, done: true });
  });
  it("lets equal meanings swap", async () => {
    const { r, p } = await raceRunning();
    await db.query("update kc_live_rooms set content = jsonb_set(jsonb_set(content, '{rounds,0,0,accepts}', '[\"r1\",\"r2\"]'), '{rounds,0,1,accepts}', '[\"r1\",\"r2\"]') where id = $1", [r.room]);
    expect(await tap(p, "l1", "r2")).toMatchObject({ correct: true });
    expect(await tap(p, "l2", "r1")).toMatchObject({ correct: true, done: true });
  });
  it("counts a tap sent twice once", async () => {
    const { p } = await raceRunning();
    const attempt = randomUUID();
    await tap(p, "l1", "r1", attempt);
    expect(await tap(p, "l1", "r1", attempt)).toMatchObject({ correct: true, score: 100 });
  });
  it("refuses cards that are not a left and a right of one round, without a penalty", async () => {
    const { p } = await raceRunning();
    await tap(p, "l1", "r1");
    for (const [left, right] of [["l2", "nope"], ["l2", "l1"], ["r2", "l2"]]) expect(await tap(p, left, right)).toEqual({ error: "invalid" });
    expect((await player(p)).score).toBe(100);
  });
  it("refuses a wrong token, and a tap in a quiz", async () => {
    const { p } = await raceRunning();
    expect(await tap(p, "l1", "r1", randomUUID(), "wrong")).toEqual({ error: "bad_token" });
    const quiz = await quizRunning();
    expect(await tap(quiz.p, "l1", "r1")).toEqual({ error: "bad_phase" });
  });
});
