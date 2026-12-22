import { describe, expect, it } from "vitest";
import type { PlayerView } from "@/lib/live/views";
import { boardFrom, settle, sync, tap, type Board } from "./matchBoardModel";

type Matching = NonNullable<PlayerView["matching"]>;
const card = (id: string) => ({ id, text: id });
const game = (matched: [string, string][] = []): Matching => ({
  rounds: [
    { left: [card("l1"), card("l2")], right: [card("r2"), card("r1")] },
    { left: [card("l3")], right: [card("r3")] },
  ],
  matched,
  total: 3,
});
const m = game();
const start = boardFrom(m);
const play = (board: Board, ...ids: string[]) => ids.reduce((at, id) => tap(at.board, m, id), { board, send: null } as ReturnType<typeof tap>);

describe("tapping cards", () => {
  it("selects a card, and moves the selection on the same side", () => {
    expect(play(start, "l1").board.selected).toBe("l1");
    expect(play(start, "l1", "l2")).toMatchObject({ board: { selected: "l2", pending: null }, send: null });
    expect(play(start, "r1", "r2").board.selected).toBe("r2");
  });
  it("clears the selection when the same card is tapped again", () => expect(play(start, "l1", "l1").board.selected).toBeNull());
  it("sends left then right, whichever came first", () => {
    expect(play(start, "l1", "r2").send).toEqual(["l1", "r2"]);
    expect(play(start, "r2", "l1")).toEqual({ board: { ...start, selected: null, pending: ["l1", "r2"] }, send: ["l1", "r2"] });
  });
  it("ignores taps while a pair is being checked", () => {
    const { board } = play(start, "l1", "r1");
    expect(tap(board, m, "l2")).toEqual({ board, send: null });
  });
  it("ignores cards already matched, and cards of another round", () => {
    const board = settle(play(start, "l1", "r1").board, m, true);
    for (const id of ["l1", "r1", "l3", "nope"]) expect(tap(board, m, id)).toEqual({ board, send: null });
  });
});

describe("hearing back", () => {
  it("keeps a right pair and frees a wrong one", () => {
    const { board } = play(start, "l1", "r1");
    expect(settle(board, m, true)).toEqual({ round: 0, selected: null, pending: null, matched: [["l1", "r1"]] });
    expect(settle(board, m, false)).toEqual(start);
  });
  it("goes on to the next round, and stays on the last one", () => {
    const one = settle(play(start, "l1", "r1").board, m, true);
    const two = settle(play(one, "l2", "r2").board, m, true);
    expect(two.round).toBe(1);
    const done = settle(play(two, "l3", "r3").board, m, true);
    expect(done).toMatchObject({ round: 1, matched: [["l1", "r1"], ["l2", "r2"], ["l3", "r3"]] });
  });
});

describe("the server's picture", () => {
  it("opens the right round after a reconnect, with the matches kept", () => {
    expect(boardFrom(game([["l1", "r1"]]))).toMatchObject({ round: 0, matched: [["l1", "r1"]] });
    expect(boardFrom(game([["l2", "r2"], ["l1", "r1"]]))).toMatchObject({ round: 1 });
    expect(boardFrom(game([["l1", "r1"], ["l2", "r2"], ["l3", "r3"]])).round).toBe(1);
  });
  it("adds pairs the phone never heard about, and drops a selection they used up", () => {
    const board = sync(play(start, "l1").board, game([["l1", "r1"]]));
    expect(board).toEqual({ round: 0, selected: null, pending: null, matched: [["l1", "r1"]] });
  });
  it("never takes back a pair the phone already has, and leaves a check running", () => {
    const one = settle(play(start, "l1", "r1").board, m, true);
    const { board } = play(one, "l2", "r2");
    expect(sync(board, game())).toBe(board);
  });
  it("counts a pair once when the picture arrives before the reply", () => {
    const { board } = play(start, "l1", "r1");
    const seen = sync(board, game([["l1", "r1"]]));
    expect(settle(seen, m, true).matched).toEqual([["l1", "r1"]]);
  });
});
