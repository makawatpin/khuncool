import { expect, it } from "vitest";
import { clockOffset, clockText } from "./clock";

it("compares the server's time with the middle of the round trip", () => {
  expect(clockOffset(1_000_000, 400, 600)).toBe(999_500);
});
it("works for a device clock that runs ahead", () => {
  expect(clockOffset(1_000, 61_000, 61_000)).toBe(-60_000);
});
it("writes time left as minutes and seconds, never below zero", () => {
  expect([120_000, 61_200, 9_001, 0, -500].map(clockText)).toEqual(["2:00", "1:02", "0:10", "0:00", "0:00"]);
});
