import { readFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";

/*
 * A real Postgres running inside the test process, with the live-room
 * migrations applied. Only what Supabase itself provides is stubbed: its
 * roles, auth.users, and the realtime table and helper the policy refers to.
 */
const SUPABASE_STUBS = `
  create role anon; create role authenticated; create role service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create schema auth;
  create table auth.users (id uuid primary key);
  create schema realtime;
  grant usage on schema realtime to anon, authenticated;
  create table realtime.messages (id bigint generated always as identity, topic text, extension text);
  alter table realtime.messages enable row level security;
  grant select, insert on realtime.messages to anon, authenticated;
  create function realtime.topic() returns text language sql stable
    as $$ select nullif(current_setting('realtime.topic', true), '') $$;
`;

const MIGRATIONS = ["20261222100000_create_kc_live.sql", "20261222110000_kc_live_fewer_calls.sql"].map((file) =>
  path.resolve(import.meta.dirname, "../supabase/migrations", file),
);

export async function openLiveDb(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_STUBS);
  for (const file of MIGRATIONS) await db.exec(readFileSync(file, "utf8"));
  return db;
}

type Json = Record<string, unknown>;

/** Calls a function that returns jsonb and gives back the value. */
export async function call<T = Json>(db: PGlite, sql: string, params: unknown[] = []): Promise<T> {
  const { rows } = await db.query<{ v: T }>(`select ${sql} as v`, params);
  return rows[0].v;
}

export async function newOwner(db: PGlite): Promise<string> {
  const id = randomUUID();
  await db.query("insert into auth.users (id) values ($1)", [id]);
  return id;
}

export const QUIZ_CONTENT = {
  game: "quiz",
  questions: [
    { prompt: "dog", choices: ["หมา", "แมว", "นก", "ปลา"], correctIndex: 0 },
    { prompt: "cat", choices: ["หมา", "แมว"], correctIndex: 1 },
  ],
};
export const MATCHING_CONTENT = {
  game: "matching",
  rounds: [
    [
      { left: "l1", right: "r1", a: "dog", b: "หมา" },
      { left: "l2", right: "r2", a: "cat", b: "แมว" },
    ],
  ],
};

export type RoomSeed = { owner: string; code: string; game: "quiz" | "matching"; reserved: number; capacity: number; replace: boolean; topic: string };

let nextCode = 100000;

export async function openRoom(db: PGlite, over: Partial<RoomSeed> = {}): Promise<Json & { owner: string; code: string }> {
  const owner = over.owner ?? (await newOwner(db));
  const code = over.code ?? String(nextCode++);
  const game = over.game ?? "quiz";
  const result = await call(db, "kc_live_open($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)", [
    owner, code, game, "ชุดทดสอบ",
    JSON.stringify(game === "quiz" ? QUIZ_CONTENT : MATCHING_CONTENT),
    JSON.stringify(game === "quiz" ? { count: 5, seconds: 20 } : { count: 8, minutes: 2 }),
    over.reserved ?? 35, `room-${over.topic ?? code}`, `host-${over.topic ?? code}`, over.capacity ?? 180, over.replace ?? false,
  ]);
  return { ...result, owner, code };
}

/** Opens a room and fails the test if that did not work. */
export async function seedRoom(db: PGlite, over: Partial<RoomSeed> = {}): Promise<{ owner: string; room: string; code: string }> {
  const r = await openRoom(db, over);
  if (typeof r.room_id !== "string") throw new Error(`room did not open: ${JSON.stringify(r)}`);
  return { owner: r.owner, room: r.room_id, code: r.code };
}

/** Puts `n` students in a room directly. */
export async function addPlayers(db: PGlite, room: string, n: number, seenSecondsAgo = 0): Promise<string[]> {
  const { rows } = await db.query<{ id: string }>(
    `insert into kc_live_players (room_id, seat, token_hash, last_seen_at)
     select $1, s, 'hash-' || s, now() - make_interval(secs => $3) from generate_series(1, $2::int) s returning id`,
    [room, n, seenSecondsAgo],
  );
  return rows.map((r) => r.id);
}

export async function roomRow(db: PGlite, room: string): Promise<Json> {
  return (await db.query<Json>("select * from kc_live_rooms where id = $1", [room])).rows[0];
}
