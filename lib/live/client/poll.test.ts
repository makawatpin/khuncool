import { expect, it } from "vitest";
import { isOlder, pollEvery } from "./poll";

it("checks often when messages do not arrive or the last read failed", () => {
  expect(pollEvery({ live: true, trouble: false })).toBe(20_000);
  expect(pollEvery({ live: false, trouble: false })).toBe(3000);
  expect(pollEvery({ live: true, trouble: true })).toBe(3000);
});

it("trusts the room's version before the time a reply was made", () => {
  const at = (version: number, serverNow: number) => ({ version, serverNow });
  expect(isOlder(at(3, 900), at(4, 800))).toBe(true);
  expect(isOlder(at(5, 700), at(4, 800))).toBe(false);
  expect(isOlder(at(4, 700), at(4, 800))).toBe(true);
  expect(isOlder(at(4, 800), at(4, 800))).toBe(false);
});
