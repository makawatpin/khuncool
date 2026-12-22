import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLASSROOMS_STORAGE_KEY } from "./storage";
import { TOOL_NAMES_KEYS, loadToolNames, setAllToolNames } from "./toolNames";

const SAMPLE = ["ตัวอย่าง 1", "ตัวอย่าง 2"];
const KEY = TOOL_NAMES_KEYS.wheel;
let saved: Map<string, string>;

beforeEach(() => {
  saved = new Map();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => saved.get(k) ?? null,
      setItem: (k: string, v: string) => void saved.set(k, v),
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

const addClass = () =>
  saved.set(
    CLASSROOMS_STORAGE_KEY,
    JSON.stringify({
      version: 1,
      activeClassroomId: "c1",
      classrooms: [{ id: "c1", name: "ป.5/1", students: [{ id: "s1", name: "ก้อง" }], createdAt: 1, updatedAt: 1 }],
    }),
  );

describe("loadToolNames", () => {
  it("shows the sample when there is nothing else", () => {
    expect(loadToolNames(KEY, SAMPLE)).toEqual(SAMPLE);
  });

  it("does not let a saved sample hide the class", () => {
    saved.set(KEY, JSON.stringify(SAMPLE));
    addClass();
    expect(loadToolNames(KEY, SAMPLE)).toEqual(["ก้อง"]);
  });

  it("keeps a list the teacher edited", () => {
    saved.set(KEY, JSON.stringify(["ข้าว", "ปอ"]));
    addClass();
    expect(loadToolNames(KEY, SAMPLE)).toEqual(["ข้าว", "ปอ"]);
  });

  it("survives broken saved data", () => {
    saved.set(KEY, "{oops");
    expect(loadToolNames(KEY, SAMPLE)).toEqual(SAMPLE);
  });
});

describe("setAllToolNames", () => {
  it("gives every name tool the chosen class", () => {
    setAllToolNames(["ก้อง"]);
    for (const key of Object.values(TOOL_NAMES_KEYS)) expect(loadToolNames(key, SAMPLE)).toEqual(["ก้อง"]);
  });

  it("never empties a tool", () => {
    saved.set(KEY, JSON.stringify(["ข้าว"]));
    setAllToolNames([]);
    expect(loadToolNames(KEY, SAMPLE)).toEqual(["ข้าว"]);
  });
});
