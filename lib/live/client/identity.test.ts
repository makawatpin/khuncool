import { beforeEach, expect, it, vi } from "vitest";
import { clearIdentity, loadIdentity, loadNames, pruneNames, saveIdentity, saveName } from "./identity";

const me = { code: "123456", playerId: "p1", token: "secret", name: "ฟ้า" };

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  });
});

it("gives back the same player for the same room code only", () => {
  saveIdentity(me);
  expect(loadIdentity("123456")).toEqual(me);
  expect(loadIdentity("654321")).toBeNull();
  clearIdentity("123456");
  expect(loadIdentity("123456")).toBeNull();
});
it.each(["{broken", "null", '{"playerId":1}'])("ignores unreadable data %s", (raw) => {
  localStorage.setItem("khuncool.live.player.123456", raw);
  expect(loadIdentity("123456")).toBeNull();
});
it("keeps names per room and removes other rooms' names only", () => {
  saveName("r1", "p1", "ฟ้า");
  saveName("r2", "p2", "ต้น");
  saveName("r2", "p3", "มะลิ");
  localStorage.setItem("khuncool.classrooms.v1", "keep");
  pruneNames("r2");
  expect(loadNames("r1")).toEqual({});
  expect(loadNames("r2")).toEqual({ p2: "ต้น", p3: "มะลิ" });
  expect(localStorage.getItem("khuncool.classrooms.v1")).toBe("keep");
  pruneNames(null);
  expect(loadNames("r2")).toEqual({});
});
it("survives a browser that refuses storage", () => {
  vi.stubGlobal("localStorage", { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); }, removeItem() { throw new Error("no"); }, length: 0, key: () => null });
  expect(() => saveIdentity(me)).not.toThrow();
  expect(loadIdentity("123456")).toBeNull();
});
