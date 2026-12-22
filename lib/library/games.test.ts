import { describe, expect, it } from "vitest";
import { gameItems } from "@/app/game-maker/templates/meta";
import { LIBRARY_GAMES, gameHref, readiness } from "./games";

const row = (a: string, b = "") => ({ id: a + b, a, b });
const mixed = { items: [row("apple", "แอปเปิล"), row("banana", "กล้วย"), row("mango")] };

describe("readiness", () => {
  it("lets games the teacher judges use every question", () => {
    expect(readiness("random-question", mixed)).toEqual({ ready: true, used: 3, total: 3, note: "" });
  });
  it("counts a repeated question once for those games", () => {
    expect(readiness("mystery-board", { items: [row("cat", "แมว"), row("cat", "เหมียว")] })).toEqual({ ready: true, used: 1, total: 1, note: "" });
  });
  it("says how many items a game that checks answers uses", () => {
    expect(readiness("quiz", mixed)).toEqual({ ready: true, used: 2, total: 3, note: "ใช้ 2 จาก 3 ข้อ" });
    expect(readiness("live", mixed)).toEqual({ ready: true, used: 2, total: 3, note: "ใช้ 2 จาก 3 ข้อ" });
  });
  it("says what is missing", () => {
    expect(readiness("matching", mixed)).toMatchObject({ ready: false, note: "ต้องมีคำตอบอีก 1 ข้อ" });
    expect(readiness("quiz", { items: [row("why")] }).note).toBe("ต้องมีคำตอบอีก 2 ข้อ");
  });
  it("asks for a different answer when all are the same", () => {
    const same = { items: [row("2+2", "4"), row("1+3", "4")] };
    expect(readiness("quiz", same)).toMatchObject({ ready: false, note: "ต้องมีคำตอบที่ต่างกันอีก 1 แบบ" });
    expect(readiness("live", same)).toMatchObject({ ready: false, note: "ต้องมีคำตอบที่ต่างกันอีก 1 แบบ" });
  });
  it("asks an empty set for a question", () => {
    for (const game of LIBRARY_GAMES) {
      expect(readiness(game.id, { items: [] })).toEqual({ ready: false, used: 0, total: 0, note: "ต้องมีคำถามอย่างน้อย 1 ข้อ" });
    }
  });
  it("does not offer anagram when no side has a 2–14 letter word", () => {
    const long = { items: [row("อธิบายสิ่งที่เรียนวันนี้ให้เพื่อนฟัง", "คำตอบยาวเกินกว่าจะเรียงได้แน่นอนในเกมนี้")] };
    expect(readiness("anagram", long)).toMatchObject({ ready: false, note: "ต้องมีคำที่ยาว 2–14 ตัวอักษร" });
    expect(readiness("anagram", { items: [row("cat")] }).note).toBe("ต้องมีคำตอบอีก 1 ข้อ");
  });
  it("explains long questions to a teacher who picks matching", () => {
    const long = { items: [1, 2, 3].map((n) => row("ก".repeat(200) + n, `${n}`)) };
    expect(readiness("matching", long).note).toBe("ต้องมีคำถามที่ไม่ยาวเกิน 120 ตัวอักษรอีก 3 ข้อ");
    expect(readiness("quiz", long).ready).toBe(true);
  });
});

it("leaves long prompts out of matching only", () => {
  const set = { items: [row("ก".repeat(200), "ข")] };
  expect(gameItems("matching", set)).toHaveLength(0);
  expect(gameItems("quiz", set)).toHaveLength(1);
});

it("builds public and app links", () => {
  expect(gameHref("quiz", "set_1", false)).toBe("/game-maker?set=set_1&play=quiz");
  expect(gameHref("live", "set_1", true)).toBe("/app/game-maker?set=set_1&live=1");
  expect(gameHref("random-question", "set_1", true)).toBe("/app/questions?fromSet=set_1");
  expect(gameHref("mystery-board", "set_1", false)).toBe("/mystery-board?fromSet=set_1");
});
