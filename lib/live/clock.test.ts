import { expect, it } from "vitest";
import { clockOffset } from "./clock";

it("compares the server's time with the middle of the round trip", () => {
  expect(clockOffset(1_000_000, 400, 600)).toBe(999_500);
});
it("works for a device clock that runs ahead", () => {
  expect(clockOffset(1_000, 61_000, 61_000)).toBe(-60_000);
});
