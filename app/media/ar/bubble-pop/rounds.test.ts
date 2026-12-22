import { describe, expect, it } from "vitest";
import type { ActivityItem } from "@/lib/activitySets/types";
import { buildCollectRounds, buildPickRounds, canPlay, collectGroups } from "./rounds";
import { COLLECT_SAMPLES } from "./samples";

const items = (rows: Array<[string, string, string?]>): ActivityItem[] =>
  rows.map(([a, b, wrong], i) => ({ id: `i${i}`, a, b, ...(wrong && { wrong }) }));
const rng = () => 0.3;

const byWord = items([["แมว", "สัตว์บก"], ["วัว", "สัตว์บก"], ["ปลา", "สัตว์น้ำ"], ["กุ้ง", "สัตว์น้ำ"]]);

describe("collect rounds", () => {
  it("groups `word | category`", () => {
    expect(collectGroups(byWord)).toEqual([
      { id: "สัตว์บก", prompt: "สัตว์บก", correct: ["แมว", "วัว"], wrong: ["ปลา", "กุ้ง"] },
      { id: "สัตว์น้ำ", prompt: "สัตว์น้ำ", correct: ["ปลา", "กุ้ง"], wrong: ["แมว", "วัว"] },
    ]);
  });
  it("groups `category | word | distractor` even with a single category", () => {
    const [round] = collectGroups(items([["สะกดถูก", "สังเกต", "สังเกตุ"], ["สะกดถูก", "อนุญาต", "อนุญาติ"]]));
    expect(round).toMatchObject({ prompt: "สะกดถูก", correct: ["สังเกต", "อนุญาต"], wrong: ["สังเกตุ", "อนุญาติ"] });
  });
  it("never lists a word that fits both categories as wrong", () => {
    const groups = collectGroups(items([["เป็ด", "บินได้"], ["นก", "บินได้"], ["เป็ด", "ว่ายน้ำได้"], ["ปลา", "ว่ายน้ำได้"], ["กุ้ง", "ว่ายน้ำได้"]]));
    for (const g of groups) expect(g.wrong).not.toContain("เป็ด");
  });
  it("cycles categories to fill the turns", () => {
    const rounds = buildCollectRounds(byWord, 4, rng);
    expect(rounds).toHaveLength(4);
    expect(rounds[0].id).toBe(rounds[2].id);
    expect(rounds[0].id).not.toBe(rounds[1].id);
  });
  it("cannot be played with a plain vocabulary set", () => {
    const vocab = items([["cat", "แมว"], ["dog", "หมา"], ["cow", "วัว"]]);
    expect(canPlay("collect", vocab)).toBe(false);
    expect(buildCollectRounds(vocab, 4, rng)).toEqual([]);
    expect(canPlay("pick", vocab)).toBe(true);
  });
  it("every built-in sample is playable", () => {
    for (const s of COLLECT_SAMPLES) {
      expect(canPlay("collect", s.items.map((item, i) => ({ id: String(i), ...item })))).toBe(true);
    }
  });
});

describe("pick rounds", () => {
  it("uses the teacher's distractor and at most three wrong bubbles", () => {
    const rounds = buildPickRounds(items([["6×7", "42", "48"], ["6×1", "6"], ["6×2", "12"], ["6×3", "18"], ["6×4", "24"]]), "all", rng);
    const q = rounds.find((r) => r.prompt === "6×7")!;
    expect(q.correct).toEqual(["42"]);
    expect(q.wrong).toHaveLength(3);
    expect(q.wrong[0]).toBe("48");
  });
  it("another right answer to the same prompt is never offered as wrong", () => {
    const rounds = buildPickRounds(items([["สัตว์บก", "แมว"], ["สัตว์บก", "วัว"], ["สัตว์น้ำ", "ปลา"]]), "all", rng);
    expect(rounds.find((r) => r.correct[0] === "แมว")!.wrong).toEqual(["ปลา"]);
  });
  it("honours the count and drops questions with nothing wrong to show", () => {
    expect(buildPickRounds(items([["a", "1"], ["b", "2"], ["c", "3"], ["d", "4"], ["e", "5"], ["f", "6"]]), 5, rng)).toHaveLength(5);
    expect(buildPickRounds(items([["a", "1"]]), "all", rng)).toEqual([]);
  });
});
