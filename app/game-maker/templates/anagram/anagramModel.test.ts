import { describe, expect, it } from "vitest";
import type { ActivityItem } from "@/lib/activitySets/types";
import {
  MAX_GRAPHEMES,
  checkWord,
  graphemes,
  isDone,
  isPlayableWord,
  nextWord,
  placeTile,
  removeTile,
  reveal,
  scramble,
  showHint,
  solveWord,
  startAnagram,
  tooLongCount,
} from "./anagramModel";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const item = (id: string, a: string, b: string): ActivityItem => ({ id, a, b });

describe("graphemes", () => {
  it("never leaves a lone combining mark", () => {
    const g = graphemes("น้ำ");
    expect(g.join("")).toBe("น้ำ");
    for (const part of g) expect(/^\p{M}/u.test(part)).toBe(false);
  });

  it("keeps Thai consonant + tone mark together", () => {
    expect(graphemes("กล้วย")).toEqual(["ก", "ล้", "ว", "ย"]);
  });

  it("is empty for empty text", () => {
    expect(graphemes("")).toEqual([]);
  });
});

describe("isPlayableWord", () => {
  it("needs 2 to 14 non-space graphemes", () => {
    expect(isPlayableWord("a")).toBe(false);
    expect(isPlayableWord("ab")).toBe(true);
    expect(isPlayableWord("a b")).toBe(true);
    expect(isPlayableWord("a".repeat(MAX_GRAPHEMES))).toBe(true);
    expect(isPlayableWord("a".repeat(MAX_GRAPHEMES + 1))).toBe(false);
    expect(isPlayableWord("abcdefghijklmno")).toBe(false);
    expect(isPlayableWord("   ")).toBe(false);
  });

  it("counts Thai by grapheme, not code point", () => {
    expect(isPlayableWord("ส้ม")).toBe(true);
    // น้ำ is a single cluster (consonant + tone + sara am): one tile, nothing to arrange.
    expect(graphemes("น้ำ")).toHaveLength(1);
    expect(isPlayableWord("น้ำ")).toBe(false);
  });
});

describe("scramble", () => {
  it("keeps spaces as fixed slots, never tiles", () => {
    const { tiles, slots } = scramble("ice cream", seeded(3));
    expect(slots).toEqual([3]);
    expect(tiles).toHaveLength(8);
    expect(tiles.some((t) => t.g === " ")).toBe(false);
  });

  it("uses exactly the original graphemes", () => {
    const { tiles } = scramble("กล้วย", seeded(5));
    expect(tiles.map((t) => t.g).sort()).toEqual(["ก", "ล้", "ว", "ย"].sort());
    expect(new Set(tiles.map((t) => t.key)).size).toBe(4);
  });

  it("never returns the original order when another exists", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { tiles } = scramble("cat", seeded(seed));
      expect(tiles.map((t) => t.g)).not.toEqual(["c", "a", "t"]);
    }
  });

  it("returns identical-letter words as they are", () => {
    expect(scramble("aa", seeded(1)).tiles.map((t) => t.g)).toEqual(["a", "a"]);
  });
});

describe("game flow", () => {
  const items = [item("1", "cat", "แมว"), item("2", "dog", "หมา"), item("3", "x", "ส้ม")];

  it("skips words that are not playable on the chosen side", () => {
    const a = startAnagram(items, "a", seeded(1));
    expect([...a.words].sort()).toEqual(["cat", "dog"]);
    const b = startAnagram(items, "b", seeded(1));
    expect(b.words).toHaveLength(3);
    expect(b.hints.slice().sort()).toEqual(["dog", "cat", "x"].sort());
  });

  it("is done at once when nothing is playable", () => {
    expect(isDone(startAnagram([item("1", "a", "b")], "a", seeded(1)))).toBe(true);
  });

  it("places and removes tiles, checks the word, null until full", () => {
    let s = startAnagram([item("1", "ice cream", "ไอศกรีม")], "a", seeded(2));
    expect(checkWord(s)).toBeNull();
    const target = graphemes("icecream");
    for (const g of target) {
      const tile = s.tiles.find((t) => t.g === g && !s.placed.includes(t.key))!;
      s = placeTile(s, tile.key);
    }
    expect(s.placed.every((k) => k !== null)).toBe(true);
    expect(checkWord(s)).toBe(true);
    // removing frees a slot again
    s = removeTile(s, 7);
    expect(s.placed[7]).toBeNull();
    expect(checkWord(s)).toBeNull();
  });

  it("detects a wrong full arrangement", () => {
    let s = startAnagram([item("1", "cat", "แมว")], "a", seeded(2));
    const order = ["t", "a", "c"];
    for (const g of order) {
      const tile = s.tiles.find((t) => t.g === g && !s.placed.includes(t.key))!;
      s = placeTile(s, tile.key);
    }
    expect(checkWord(s)).toBe(false);
  });

  it("ignores placing a used tile or into a full board", () => {
    let s = startAnagram([item("1", "cat", "แมว")], "a", seeded(2));
    s = placeTile(s, s.tiles[0].key);
    expect(placeTile(s, s.tiles[0].key)).toBe(s);
  });

  it("hint, reveal and advance", () => {
    let s = startAnagram(items.slice(0, 2), "a", seeded(4));
    expect(s.hintShown).toBe(false);
    s = showHint(s);
    expect(s.hintShown).toBe(true);
    s = reveal(s);
    expect(s.revealed).toBe(true);
    expect(checkWord(s)).toBe(true);
    s = solveWord(s);
    expect(s.solved).toBe(0);
    s = nextWord(s, seeded(9));
    expect(s.index).toBe(1);
    expect(s.hintShown).toBe(false);
    expect(s.revealed).toBe(false);
    expect(s.placed.every((k) => k === null)).toBe(true);
    s = nextWord(s, seeded(9));
    expect(isDone(s)).toBe(true);
  });

  it("counts a self-solved word", () => {
    let s = startAnagram([item("1", "ab", "x")], "a", seeded(1));
    for (const g of ["a", "b"]) {
      s = placeTile(s, s.tiles.find((t) => t.g === g && !s.placed.includes(t.key))!.key);
    }
    expect(solveWord(s).solved).toBe(1);
  });
});

describe("tooLongCount", () => {
  it("counts items over the limit on the chosen side only", () => {
    const items = [item("1", "short", "x".repeat(20)), item("2", "y".repeat(15), "z")];
    expect(tooLongCount(items, "a")).toBe(1);
    expect(tooLongCount(items, "b")).toBe(1);
    expect(tooLongCount([item("1", "ok", "ok")], "a")).toBe(0);
  });
});
