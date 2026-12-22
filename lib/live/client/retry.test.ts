import { describe, expect, it, vi } from "vitest";
import { LiveError } from "./api";
import { retrying } from "./retry";

const failing = (codes: string[]) =>
  vi.fn(async () => {
    const code = codes.shift();
    if (code) throw new LiveError(code);
    return "ok";
  });

describe("retrying", () => {
  it("sends again when no answer came back or the server stumbled", async () => {
    const send = failing(["offline", "failed"]);
    expect(await retrying(send, 0)).toBe("ok");
    expect(send).toHaveBeenCalledTimes(3);
  });
  it("gives up after three", async () => {
    const send = failing(["offline", "offline", "offline", "offline"]);
    await expect(retrying(send, 0)).rejects.toThrow("offline");
    expect(send).toHaveBeenCalledTimes(3);
  });
  it("does not repeat a request the server refused", async () => {
    const send = failing(["used"]);
    await expect(retrying(send, 0)).rejects.toThrow("used");
    expect(send).toHaveBeenCalledTimes(1);
  });
});
