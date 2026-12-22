import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { seatStatus } from "../capacity";
import { buildContent, checkPair, cleanName, parseOpenInput } from "../content";
import { LIVE_CAPACITY, ROOM_MAX, type LiveContent, type LiveGame, type LivePhase, type OpenInput } from "../types";
import { toHostView, toPlayerView, type AnswerRow, type HostView, type MatchRow, type PlayerRow, type RoomRow } from "../views";

/*
 * What each /api/live route does, with the database, Realtime and the clock
 * passed in so tests need none of them.
 *
 * A student's name appears in `join` and `rename` only, on its way to the
 * teacher's channel. It must not reach the store, a log or a URL.
 */

export type Failure = { error: string; left?: number };
type OrFailure<T> = Promise<T | Failure>;

export type LiveStore = {
  usedSeats(): Promise<number>;
  open(args: {
    owner: string;
    code: string;
    title: string;
    game: LiveGame;
    content: LiveContent;
    settings: OpenInput["settings"];
    seats: number;
    roomTopic: string;
    hostTopic: string;
    capacity: number;
    replace: boolean;
  }): OrFailure<{ room_id: string }>;
  command(args: { owner: string; room: string; version: number; command: string; player: string | null }): OrFailure<{ version: number; phase: LivePhase }>;
  touchHost(owner: string): Promise<RoomRow | null>;
  join(args: { code: string; tokenHash: string }): OrFailure<{ player_id: string; seat: number; room_id: string; room_topic: string; host_topic: string }>;
  player(args: { player: string; tokenHash: string }): OrFailure<{ room: RoomRow; player: PlayerRow }>;
  answer(args: { player: string; tokenHash: string; question: number; choice: number }): OrFailure<{ ok: boolean; host_topic: string }>;
  match(args: {
    player: string;
    tokenHash: string;
    playNo: number;
    attempt: string;
    left: string;
    right: string;
    correct: boolean;
    total: number;
  }): OrFailure<{ correct: boolean; score: number; done: boolean; host_topic: string }>;
  rows(args: { room: string; playNo: number; player: string | null }): Promise<{ players: PlayerRow[]; answers: AnswerRow[]; matches: MatchRow[] }>;
};
export type Broadcast = (topic: string, event: "changed" | "name" | "names-please", payload: Record<string, unknown>) => Promise<void>;
export type LiveDeps = {
  store: LiveStore;
  broadcast: Broadcast;
  userIdFor(accessToken: string): Promise<string | null>;
  now(): number;
  rng(): number;
};
export type Reply = { status: number; body: unknown };

const STATUS: Record<string, number> = {
  invalid: 400,
  too_few: 400,
  bad_choice: 400,
  bad_command: 400,
  bad_token: 401,
  signed_out: 401,
  removed: 403,
  locked: 403,
  not_found: 404,
  closed: 410,
  failed: 500,
};
const ok = (body: unknown): Reply => ({ status: 200, body });
const fail = (failure: Failure | string): Reply => {
  const body = typeof failure === "string" ? { error: failure } : failure;
  // Everything not listed is "right request, wrong moment".
  return { status: STATUS[body.error] ?? 409, body };
};
const failed = (value: object): value is Failure => "error" in value;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
// Bounded, so a huge number is a bad request rather than a database error.
const isIndex = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1_000_000;
const isCardId = (v: unknown): v is string => typeof v === "string" && v.length <= 16;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Realtime is a hint; every client also polls. A failed message never fails the request. */
async function tell(deps: LiveDeps, ...message: Parameters<Broadcast>): Promise<void> {
  try {
    await deps.broadcast(...message);
  } catch (error) {
    console.error("live broadcast failed:", message[1], error instanceof Error ? error.message : "unknown");
  }
}

async function teacherId(request: Request, deps: LiveDeps): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  return token ? deps.userIdFor(token) : null;
}

function phone(request: Request): { player: string; tokenHash: string } | null {
  const player = request.headers.get("x-live-player");
  const token = request.headers.get("x-live-token");
  return isUuid(player) && token ? { player, tokenHash: hash(token) } : null;
}

async function hostView(room: RoomRow, deps: LiveDeps): Promise<HostView> {
  const { players, answers, matches } = await deps.store.rows({ room: room.id, playNo: room.play_no, player: null });
  return toHostView(room, players, answers, matches, deps.now());
}

async function playerView(room: RoomRow, me: PlayerRow, deps: LiveDeps) {
  const { players, answers, matches } = await deps.store.rows({ room: room.id, playNo: room.play_no, player: me.id });
  return toPlayerView(room, me, players, answers, matches, deps.now());
}

/* ---------------------------------------------------------------- teacher */

export async function getCapacity(request: Request, deps: LiveDeps): Promise<Reply> {
  if (!(await teacherId(request, deps))) return fail("signed_out");
  const seats = Number(new URL(request.url).searchParams.get("seats"));
  if (!Number.isInteger(seats) || seats < 1 || seats > ROOM_MAX) return fail("invalid");
  return ok(seatStatus(await deps.store.usedSeats(), seats));
}

export async function getRoom(request: Request, deps: LiveDeps): Promise<Reply> {
  const owner = await teacherId(request, deps);
  if (!owner) return fail("signed_out");
  const room = await deps.store.touchHost(owner);
  return ok({ room: room && (await hostView(room, deps)) });
}

const CODE_TRIES = 5;

export async function openRoom(request: Request, deps: LiveDeps): Promise<Reply> {
  const owner = await teacherId(request, deps);
  if (!owner) return fail("signed_out");
  const input = parseOpenInput(await readJson(request));
  if (!input) return fail("invalid");
  const content = buildContent(input, deps.rng);
  if (!content) return fail("too_few");

  for (let i = 0; i < CODE_TRIES; i++) {
    const result = await deps.store.open({
      owner,
      code: String(Math.floor(deps.rng() * 1_000_000)).padStart(6, "0"),
      title: input.title,
      game: input.game,
      content,
      settings: input.settings,
      seats: input.seats,
      roomTopic: `live:${randomUUID()}`,
      hostTopic: `live-host:${randomUUID()}`,
      capacity: LIVE_CAPACITY,
      replace: input.replace,
    });
    if (!failed(result)) {
      const room = await deps.store.touchHost(owner);
      return room ? ok({ room: await hostView(room, deps) }) : fail("failed");
    }
    if (result.error !== "code_taken") {
      return fail(result.left === undefined ? result.error : { error: result.error, left: result.left });
    }
  }
  return fail("failed");
}

export async function commandRoom(request: Request, deps: LiveDeps): Promise<Reply> {
  const owner = await teacherId(request, deps);
  if (!owner) return fail("signed_out");
  const body = await readJson(request);
  if (!body || !isUuid(body.roomId) || !isIndex(body.version) || typeof body.command !== "string") return fail("invalid");
  if (body.playerId !== undefined && !isUuid(body.playerId)) return fail("invalid");

  const before = await deps.store.touchHost(owner);
  if (!before || before.id !== body.roomId) return fail("closed");
  if (body.command === "request-names") {
    await tell(deps, before.room_topic, "names-please", {});
    return ok({ room: await hostView(before, deps) });
  }

  const result = await deps.store.command({
    owner,
    room: body.roomId,
    version: body.version,
    command: body.command,
    player: body.playerId ?? null,
  });
  if (failed(result)) return fail(result.error);
  await tell(deps, before.room_topic, "changed", {});
  const after = await deps.store.touchHost(owner);
  return ok({ room: after && (await hostView(after, deps)) });
}

/* ---------------------------------------------------------------- student */

export async function join(request: Request, deps: LiveDeps): Promise<Reply> {
  const body = await readJson(request);
  const name = cleanName(body?.name);
  if (!body || !name || typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) return fail("invalid");

  const token = randomBytes(24).toString("hex");
  const joined = await deps.store.join({ code: body.code, tokenHash: hash(token) });
  if (failed(joined)) return fail(joined.error);
  await tell(deps, joined.host_topic, "name", { playerId: joined.player_id, name });
  const who = await deps.store.player({ player: joined.player_id, tokenHash: hash(token) });
  if (failed(who)) return fail(who.error);
  return ok({ playerId: joined.player_id, token, state: await playerView(who.room, who.player, deps) });
}

export async function getState(request: Request, deps: LiveDeps): Promise<Reply> {
  const me = phone(request);
  if (!me) return fail("bad_token");
  const who = await deps.store.player(me);
  return failed(who) ? fail(who.error) : ok(await playerView(who.room, who.player, deps));
}

export async function answer(request: Request, deps: LiveDeps): Promise<Reply> {
  const me = phone(request);
  if (!me) return fail("bad_token");
  const body = await readJson(request);
  if (!body || !isIndex(body.question) || !isIndex(body.choice)) return fail("invalid");
  const result = await deps.store.answer({ ...me, question: body.question, choice: body.choice });
  if (failed(result)) return fail(result.error);
  await tell(deps, result.host_topic, "changed", {});
  return ok({ ok: true });
}

export async function match(request: Request, deps: LiveDeps): Promise<Reply> {
  const me = phone(request);
  if (!me) return fail("bad_token");
  const body = await readJson(request);
  if (!body || !isIndex(body.playNo) || !isUuid(body.attempt) || !isCardId(body.left) || !isCardId(body.right)) return fail("invalid");
  const who = await deps.store.player(me);
  if (failed(who)) return fail(who.error);
  if (who.room.content.game !== "matching") return fail("bad_phase");
  const { rounds } = who.room.content;
  const correct = checkPair(rounds, body.left, body.right);
  if (correct === null) return fail("invalid");
  const result = await deps.store.match({
    ...me,
    playNo: body.playNo,
    attempt: body.attempt,
    left: body.left,
    right: body.right,
    correct,
    total: rounds.flat().length,
  });
  if (failed(result)) return fail(result.error);
  // The teacher's screen reads progress every second; only a finished board is worth a message.
  if (result.done) await tell(deps, result.host_topic, "changed", {});
  return ok({ correct: result.correct, score: result.score, done: result.done });
}

export async function rename(request: Request, deps: LiveDeps): Promise<Reply> {
  const me = phone(request);
  if (!me) return fail("bad_token");
  const name = cleanName((await readJson(request))?.name);
  if (!name) return fail("invalid");
  const who = await deps.store.player(me);
  if (failed(who)) return fail(who.error);
  await tell(deps, who.room.host_topic, "name", { playerId: who.player.id, name });
  return ok({ ok: true });
}
