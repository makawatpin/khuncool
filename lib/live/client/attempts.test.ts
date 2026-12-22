import { expect, it } from "vitest";
import { attempts } from "./attempts";

it("keeps one id for a tap until the server's verdict is heard", () => {
  let n = 0;
  const a = attempts(() => `id${++n}`);
  expect(a.idFor("1:L1:R2")).toBe("id1");
  expect(a.idFor("1:L1:R2")).toBe("id1");
  expect(a.idFor("1:L1:R3")).toBe("id2");
  a.heard("1:L1:R2");
  expect(a.idFor("1:L1:R2")).toBe("id3");
});
