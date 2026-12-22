import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addPlayers, call, newOwner, openLiveDb, openRoom, roomRow, seedRoom } from "@/test/liveDb";

let db: PGlite;
beforeAll(async () => {
  db = await openLiveDb();
}, 60_000);
// Each test runs in a transaction that is thrown away.
beforeEach(() => db.exec("begin"));
afterEach(() => db.exec("rollback"));

const used = () => call<number>(db, "kc_live_used_seats()");
const command = async (r: { owner: string; room: string }, cmd: string, over: { version?: number; player?: string; owner?: string } = {}) => {
  const version = over.version ?? ((await roomRow(db, r.room)).version as number);
  return call(db, "kc_live_command($1,$2,$3,$4,$5)", [over.owner ?? r.owner, r.room, version, cmd, over.player ?? null]);
};
const age = (room: string, column: string, interval: string) =>
  db.query(`update kc_live_rooms set ${column} = now() - $2::interval where id = $1`, [room, interval]);

describe("opening", () => {
  it("starts in the lobby at version 1", async () => {
    const r = await seedRoom(db);
    expect(await roomRow(db, r.room)).toMatchObject({ phase: "lobby", version: 1, play_no: 1, locked: false });
  });
  it("tells a teacher about the room they already have", async () => {
    const r = await seedRoom(db);
    expect(await openRoom(db, { owner: r.owner })).toMatchObject({ error: "has_open_room", room_id: r.room });
  });
  it("closes the old room when asked to replace it", async () => {
    const r = await seedRoom(db);
    const next = await seedRoom(db, { owner: r.owner, replace: true });
    expect((await roomRow(db, r.room)).phase).toBe("closed");
    expect((await roomRow(db, next.room)).phase).toBe("lobby");
  });
  it("keeps the old room when the replacement does not fit", async () => {
    const r = await seedRoom(db, { reserved: 10 });
    expect(await openRoom(db, { owner: r.owner, replace: true, capacity: 20, reserved: 35 })).toMatchObject({ error: "no_space" });
    expect((await roomRow(db, r.room)).phase).toBe("lobby");
  });
  it("counts the replaced room's seats as free", async () => {
    const r = await seedRoom(db, { reserved: 35 });
    expect(await openRoom(db, { owner: r.owner, replace: true, capacity: 40, reserved: 35 })).toHaveProperty("room_id");
  });
  it("refuses a code in use, and allows it again once that room closes", async () => {
    const r = await seedRoom(db);
    expect(await openRoom(db, { code: r.code })).toMatchObject({ error: "code_taken" });
    await command(r, "close");
    expect(await openRoom(db, { code: r.code, topic: "second" })).toHaveProperty("room_id");
  });
  it("books the last seats exactly and refuses one more", async () => {
    await seedRoom(db, { reserved: 48 }); // 49
    await seedRoom(db, { reserved: 48 }); // 98
    await seedRoom(db, { reserved: 45 }); // 144
    expect(await used()).toBe(144);
    expect(await openRoom(db, { reserved: 36 })).toMatchObject({ error: "no_space", left: 35 });
    expect(await openRoom(db, { reserved: 35 })).toHaveProperty("room_id");
    expect(await used()).toBe(180);
  });
});

describe("used seats", () => {
  it("counts online players once they outnumber the booking", async () => {
    const r = await seedRoom(db, { reserved: 5 });
    await addPlayers(db, r.room, 8);
    expect(await used()).toBe(9);
  });
  it("ignores players not seen for 45 seconds", async () => {
    const r = await seedRoom(db, { reserved: 1 });
    await addPlayers(db, r.room, 8, 46);
    expect(await used()).toBe(2);
  });
  it("releases the booking 3 minutes after the teacher leaves", async () => {
    const r = await seedRoom(db, { reserved: 35 });
    await addPlayers(db, r.room, 4);
    await age(r.room, "host_seen_at", "4 minutes");
    expect(await used()).toBe(4);
  });
  it("is 0 for a closed room", async () => {
    const r = await seedRoom(db);
    await command(r, "close");
    expect(await used()).toBe(0);
  });
});

describe.each([
  ["the teacher is gone 31 minutes", "host_seen_at", "31 minutes"],
  ["it is 3 hours and a minute old", "created_at", "181 minutes"],
])("a room expires when %s", (_name, column, interval) => {
  it("for commands, the teacher's own lookup, seats and the topic", async () => {
    const r = await seedRoom(db);
    await age(r.room, column, interval);
    expect(await used()).toBe(0);
    expect(await call(db, "kc_live_topic_open($1)", [`room-${r.code}`])).toBe(false);
    expect(await command(r, "lock")).toEqual({ error: "closed" });
    expect(await call(db, "kc_live_touch_host($1)", [r.owner])).toBeNull();
    expect(await openRoom(db, { owner: r.owner })).toHaveProperty("room_id");
  });
});

describe("commands", () => {
  it("will not start an empty room", async () => {
    expect(await command(await seedRoom(db), "start")).toEqual({ error: "empty" });
  });
  it("starts a quiz on question 0 with its deadline", async () => {
    const r = await seedRoom(db);
    await addPlayers(db, r.room, 1);
    expect(await command(r, "start")).toEqual({ version: 2, phase: "question" });
    const row = await roomRow(db, r.room);
    expect(row.question_index).toBe(0);
    expect((row.deadline as Date).getTime() - (row.started_at as Date).getTime()).toBe(20_000);
  });
  it("starts matching 3 seconds ahead", async () => {
    const r = await seedRoom(db, { game: "matching" });
    await addPlayers(db, r.room, 1);
    expect(await command(r, "start")).toMatchObject({ phase: "playing" });
    const { rows } = await db.query<{ lead: number; length: number }>(
      "select extract(epoch from started_at - now())::int lead, extract(epoch from deadline - started_at)::int length from kc_live_rooms where id = $1",
      [r.room],
    );
    expect(rows[0]).toEqual({ lead: 3, length: 120 });
  });
  it("advances one question when next is pressed twice", async () => {
    const r = await seedRoom(db);
    await addPlayers(db, r.room, 1);
    await command(r, "start");
    await command(r, "reveal");
    const version = (await roomRow(db, r.room)).version as number;
    expect(await command(r, "next", { version })).toMatchObject({ phase: "question" });
    expect(await command(r, "next", { version })).toEqual({ error: "stale" });
    expect((await roomRow(db, r.room)).question_index).toBe(1);
  });
  it("finishes after the last reveal", async () => {
    const r = await seedRoom(db);
    await addPlayers(db, r.room, 1);
    for (const c of ["start", "reveal", "next", "reveal"]) await command(r, c);
    expect(await command(r, "next")).toMatchObject({ phase: "finished" });
  });
  it.each(["reveal", "next", "finish", "replay"])("refuses %s in the lobby", async (cmd) => {
    expect(await command(await seedRoom(db), cmd)).toEqual({ error: "bad_phase" });
  });
  it("can end a game early", async () => {
    const r = await seedRoom(db);
    await addPlayers(db, r.room, 1);
    await command(r, "start");
    expect(await command(r, "finish")).toMatchObject({ phase: "finished" });
  });
  it("hides the room from another teacher", async () => {
    const r = await seedRoom(db);
    expect(await command(r, "close", { owner: await newOwner(db) })).toEqual({ error: "not_found" });
  });
  it("refuses everything after closing", async () => {
    const r = await seedRoom(db);
    expect(await command(r, "close")).toMatchObject({ phase: "closed" });
    expect(await command(r, "start")).toEqual({ error: "closed" });
  });
  it("replays with the scores cleared", async () => {
    const r = await seedRoom(db);
    await addPlayers(db, r.room, 2);
    await command(r, "start");
    await command(r, "finish");
    await db.query("update kc_live_players set score = 300, finished_at = now() where room_id = $1", [r.room]);
    expect(await command(r, "replay")).toMatchObject({ phase: "lobby" });
    expect(await roomRow(db, r.room)).toMatchObject({ play_no: 2, question_index: 0, started_at: null, deadline: null });
    const { rows } = await db.query("select score, finished_at from kc_live_players where room_id = $1", [r.room]);
    expect(rows).toEqual([{ score: 0, finished_at: null }, { score: 0, finished_at: null }]);
  });
  it("locks, unlocks and removes a player of this room only", async () => {
    const r = await seedRoom(db);
    const other = await seedRoom(db);
    const [mine] = await addPlayers(db, r.room, 1);
    const [theirs] = await addPlayers(db, other.room, 1);
    await command(r, "lock");
    expect((await roomRow(db, r.room)).locked).toBe(true);
    await command(r, "unlock");
    expect((await roomRow(db, r.room)).locked).toBe(false);
    await command(r, "kick", { player: mine });
    await command(r, "kick", { player: theirs });
    const { rows } = await db.query<{ id: string }>("select id from kc_live_players where removed");
    expect(rows.map((x) => x.id)).toEqual([mine]);
  });
  it("rejects an unknown command", async () => {
    expect(await command(await seedRoom(db), "explode")).toEqual({ error: "bad_command" });
  });
});

describe("the teacher's own lookup", () => {
  it("returns the open room and marks the teacher as present", async () => {
    const r = await seedRoom(db);
    await age(r.room, "host_seen_at", "10 minutes");
    expect(await call(db, "kc_live_touch_host($1)", [r.owner])).toMatchObject({ id: r.room, phase: "lobby" });
    const { rows } = await db.query<{ fresh: boolean }>("select host_seen_at = now() fresh from kc_live_rooms where id = $1", [r.room]);
    expect(rows[0].fresh).toBe(true);
  });
  it("is null without a room", async () => {
    expect(await call(db, "kc_live_touch_host($1)", [await newOwner(db)])).toBeNull();
  });
});

describe("clean-up", () => {
  it("deletes rooms closed over an hour ago or created over 12 hours ago, with their players", async () => {
    const [closedLong, closedNow, ancient, open] = [await seedRoom(db), await seedRoom(db), await seedRoom(db), await seedRoom(db)];
    for (const r of [closedLong, closedNow, ancient, open]) await addPlayers(db, r.room, 1);
    await command(closedLong, "close");
    await command(closedNow, "close");
    await age(closedLong.room, "closed_at", "61 minutes");
    await age(ancient.room, "created_at", "721 minutes");
    expect(await call(db, "kc_live_purge()")).toBe(2);
    const { rows } = await db.query<{ id: string }>("select id from kc_live_rooms");
    expect(rows.map((x) => x.id).sort()).toEqual([closedNow.room, open.room].sort());
    expect((await db.query("select 1 from kc_live_players")).rows).toHaveLength(2);
  });
});

describe("what the public key can do", () => {
  const asAnon = async (sql: string, params: unknown[] = []) => {
    await db.exec("savepoint s; set local role anon");
    try {
      return await db.query(sql, params);
    } finally {
      await db.exec("rollback to savepoint s");
    }
  };
  it.each(["kc_live_rooms", "kc_live_players", "kc_live_answers", "kc_live_matches"])("cannot read %s", async (table) => {
    await expect(asAnon(`select * from ${table}`)).rejects.toThrow(/permission denied/);
  });
  it("cannot call the room functions", async () => {
    await expect(asAnon("select kc_live_used_seats()")).rejects.toThrow(/permission denied/);
    await expect(asAnon("select kc_live_purge()")).rejects.toThrow(/permission denied/);
    await expect(asAnon("select kc_live_touch_host(gen_random_uuid())")).rejects.toThrow(/permission denied/);
  });
  it("can listen to an open room's topic only, and never send", async () => {
    const r = await seedRoom(db);
    await db.query("insert into realtime.messages (topic, extension) values ('x', 'broadcast')");
    const listen = async (topic: string) => {
      await db.query("select set_config('realtime.topic', $1, true)", [topic]);
      return (await asAnon("select 1 from realtime.messages")).rows.length;
    };
    expect(await listen(`room-${r.code}`)).toBe(1);
    expect(await listen(`host-${r.code}`)).toBe(1);
    expect(await listen("room-unknown")).toBe(0);
    await db.query("select set_config('realtime.topic', $1, true)", [`room-${r.code}`]);
    await expect(asAnon("insert into realtime.messages (topic, extension) values ('x', 'broadcast')")).rejects.toThrow(/row-level security/);
    await command(r, "close");
    expect(await listen(`room-${r.code}`)).toBe(0);
  });
});
