import { describe, expect, it } from "vitest";
import { toHostView, toPlayerView, type AnswerRow, type MatchRow, type PlayerRow, type RoomRow } from "./views";

const NOW = Date.parse("2026-12-22T03:00:10.000Z");
const iso = (ms: number) => new Date(ms).toISOString();

const quizRoom = (over: Partial<RoomRow> = {}): RoomRow => ({
  id: "room", code: "123456", title: "สัตว์", game: "quiz", phase: "question", locked: false,
  content: {
    game: "quiz",
    questions: [
      { prompt: "PROMPT-dog", choices: ["หมา", "แมว", "นก"], correctIndex: 0 },
      { prompt: "PROMPT-cat", choices: ["หมา", "แมว"], correctIndex: 1 },
    ],
  },
  settings: { count: 5, seconds: 20 }, question_index: 1,
  started_at: iso(NOW - 5000), deadline: iso(NOW + 15000),
  room_topic: "room-topic", host_topic: "SECRET-host-topic", play_no: 1, version: 7, ...over,
});
const pair = (i: number) => ({ left: `L${i}`, right: `R${i}`, a: `คำ${i}`, b: `แปล${i}` });
const raceRoom = (over: Partial<RoomRow> = {}): RoomRow => ({
  ...quizRoom(), game: "matching", phase: "playing", question_index: 0,
  content: { game: "matching", rounds: [[pair(1), pair(2), pair(3), pair(4)], [pair(5), pair(6), pair(7)]] },
  settings: { count: 7, minutes: 2 }, ...over,
});
const player = (id: string, over: Partial<PlayerRow> = {}): PlayerRow => ({
  id, seat: Number(id.replace(/\D/g, "")) || 1, score: 0, finished_at: null, last_seen_at: iso(NOW - 1000), removed: false, ...over,
});
const answer = (player_id: string, question_index: number, choice: number, points: number, play_no = 1): AnswerRow => ({
  player_id, play_no, question_index, choice, correct: points > 0, points,
});
const match = (player_id: string, left_card: string, right_card: string, correct: boolean, play_no = 1): MatchRow => ({
  player_id, play_no, left_card, right_card, correct,
});

describe("what a student sees in a quiz", () => {
  const me = player("p1", { score: 270 });
  const answers = [answer("p1", 0, 0, 130), answer("p1", 1, 1, 140)];

  it("gives nothing away while the question is open", () => {
    const view = toPlayerView(quizRoom(), me, [me], answers, [], NOW);
    expect(view.question).toEqual({ index: 1, total: 2, choiceCount: 2, picked: 1, result: null });
    expect(view.me).toEqual({ id: "p1", seat: 1, score: 130, rank: null });
    const text = JSON.stringify(view);
    for (const secret of ["correct", "PROMPT", "หมา", "แมว", "SECRET"]) expect(text).not.toContain(secret);
  });
  it("shows the result, total and rank on the reveal", () => {
    const rival = player("p2", { score: 300 });
    const view = toPlayerView(quizRoom({ phase: "reveal" }), me, [me, rival], answers, [], NOW);
    expect(view.question?.result).toEqual({ correctIndex: 1, correct: true, points: 140 });
    expect(view.me).toEqual({ id: "p1", seat: 1, score: 270, rank: 2 });
  });
  it("tells someone who did not answer that they got nothing", () => {
    const view = toPlayerView(quizRoom({ phase: "reveal" }), me, [me], [], [], NOW);
    expect(view.question).toMatchObject({ picked: null, result: { correctIndex: 1, correct: false, points: 0 } });
  });
  it("ignores answers from an earlier play", () => {
    const view = toPlayerView(quizRoom({ play_no: 2 }), player("p1"), [player("p1")], answers, [], NOW);
    expect(view.question?.picked).toBeNull();
    expect(view.me.score).toBe(0);
  });
  it.each([quizRoom, raceRoom])("sends no content in the lobby", (room) => {
    const view = toPlayerView(room({ phase: "lobby", started_at: null, deadline: null }), me, [me], [], [], NOW);
    expect(view.question).toBeNull();
    expect(view.matching).toBeNull();
  });
  it("gives times as epoch milliseconds, with the server's own clock", () => {
    expect(toPlayerView(quizRoom(), me, [me], [], [], NOW)).toMatchObject({ serverNow: NOW, startedAt: NOW - 5000, deadline: NOW + 15000 });
  });
});

describe("what a student sees in matching", () => {
  const boardOf = (id: string) => toPlayerView(raceRoom(), player(id), [player(id)], [], [], NOW).matching!;

  it("does not order the cards by anything the phone knows", () => {
    const orders = Array.from({ length: 8 }, (_, i) =>
      JSON.stringify(toPlayerView(raceRoom({ host_topic: `secret-${i}` }), player("p1"), [player("p1")], [], [], NOW).matching));
    expect(new Set(orders).size).toBeGreaterThan(1);
  });
  it("never sends which cards belong together", () => {
    const rounds = [[1, 2, 3].map((i) => ({ ...pair(i), accepts: [`SECRET${i}`] }))];
    const view = toPlayerView(raceRoom({ content: { game: "matching", rounds } }), player("p1"), [player("p1")], [], [], NOW);
    expect(view.matching?.total).toBe(3);
    expect(JSON.stringify(view)).not.toMatch(/accepts|SECRET/);
  });

  it("has every card of every round once", () => {
    const board = boardOf("p1");
    expect(board.total).toBe(7);
    expect(board.rounds.map((r) => r.left.map((c) => c.id).sort())).toEqual([["L1", "L2", "L3", "L4"], ["L5", "L6", "L7"]]);
    expect(board.rounds.map((r) => r.right.map((c) => c.id).sort())).toEqual([["R1", "R2", "R3", "R4"], ["R5", "R6", "R7"]]);
  });
  it("does not line pairs up, and differs between students", () => {
    const orders = Array.from({ length: 20 }, (_, i) => JSON.stringify(boardOf(`p${i}`).rounds));
    expect(new Set(orders).size).toBeGreaterThan(10);
    const aligned = Array.from({ length: 20 }, (_, i) => boardOf(`p${i}`)).filter((b) =>
      b.rounds.every((r) => r.left.every((c, k) => c.id.slice(1) === r.right[k].id.slice(1))),
    );
    expect(aligned.length).toBeLessThan(3);
  });
  it("keeps one student's order across reloads", () => expect(boardOf("p3")).toEqual(boardOf("p3")));
  it("sends only an id and a text per card", () => {
    expect(Object.keys(boardOf("p1").rounds[0].left[0]).sort()).toEqual(["id", "text"]);
  });
  it("restores the pairs already found and leaves misses out", () => {
    const me = player("p1", { score: 80 });
    const view = toPlayerView(raceRoom(), me, [me], [], [match("p1", "L1", "R1", true), match("p1", "L2", "R3", false), match("p2", "L4", "R4", true)], NOW);
    expect(view.matching?.matched).toEqual([["L1", "R1"]]);
    expect(view.me.rank).toBeNull();
  });
  it("shows the rank once the student's own board is done", () => {
    const me = player("p1", { score: 700, finished_at: iso(NOW) });
    expect(toPlayerView(raceRoom(), me, [me], [], [], NOW).me.rank).toBe(1);
  });
});

describe("what the teacher sees", () => {
  const players = [
    player("p1", { score: 150 }),
    player("p2", { score: 100, last_seen_at: iso(NOW - 46_000) }),
    player("p3", { score: 0, removed: true }),
  ];

  it("hides the answer and the counts until the reveal", () => {
    const answers = [answer("p1", 1, 1, 150)];
    expect(toHostView(quizRoom(), players, answers, [], NOW).question).toEqual({
      index: 1, total: 2, prompt: "PROMPT-cat", choices: ["หมา", "แมว"], answered: 1, correctIndex: null, counts: null,
    });
    expect(toHostView(quizRoom({ phase: "reveal" }), players, answers, [], NOW).question).toMatchObject({ correctIndex: 1, counts: [0, 1] });
  });
  it("counts answers to this question of this play only", () => {
    const answers = [answer("p1", 0, 0, 100), answer("p1", 1, 1, 100, 2), answer("p2", 1, 0, 0)];
    expect(toHostView(quizRoom(), players, answers, [], NOW).question?.answered).toBe(1);
  });
  it("leaves removed players out and knows who is online", () => {
    const view = toHostView(quizRoom({ phase: "reveal" }), players, [], [], NOW);
    expect(view.players.map((p) => [p.id, p.online, p.rank])).toEqual([["p1", true, 1], ["p2", false, 2]]);
  });
  it("sees that a late joiner answered the current question", () => {
    const view = toHostView(quizRoom(), players, [answer("p1", 1, 1, 150)], [], NOW);
    expect(view.players[0]).toMatchObject({ answeredNow: true, progress: 1 });
    expect(view.players[1]).toMatchObject({ answeredNow: false, progress: 0 });
  });
  it("counts found pairs as progress in matching", () => {
    const view = toHostView(raceRoom(), players, [], [match("p1", "L1", "R1", true), match("p1", "L2", "R3", false)], NOW);
    expect(view.players[0].progress).toBe(1);
    expect(view.matching).toEqual({ totalPairs: 7 });
  });
  it("lists the most missed questions only at the end", () => {
    const answers = [answer("p1", 0, 1, 0), answer("p2", 0, 2, 0), answer("p1", 1, 0, 0), answer("p2", 1, 1, 100)];
    expect(toHostView(quizRoom({ phase: "reveal" }), players, answers, [], NOW).misses).toEqual([]);
    expect(toHostView(quizRoom({ phase: "finished" }), players, answers, [], NOW).misses).toEqual([
      { label: "PROMPT-dog", count: 2 },
      { label: "PROMPT-cat", count: 1 },
    ]);
  });
  it("lists at most three mixed-up pairs, by the left card", () => {
    const misses = [
      match("p1", "L1", "R2", false), match("p1", "L1", "R3", false), match("p2", "L1", "R2", false),
      match("p1", "L2", "R1", false), match("p2", "L2", "R1", false),
      match("p1", "L3", "R1", false), match("p2", "L3", "R1", false), match("p1", "L4", "R1", false), match("p1", "L5", "R5", true),
    ];
    const view = toHostView(raceRoom({ phase: "finished" }), players, [], misses, NOW);
    expect(view.misses).toEqual([
      { label: "คำ1 – แปล1", count: 3 },
      { label: "คำ2 – แปล2", count: 2 },
      { label: "คำ3 – แปล3", count: 2 },
    ]);
  });
});
