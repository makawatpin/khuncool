import { afterEach, expect, it, vi } from "vitest";

afterEach(() => vi.restoreAllMocks());

/** Each test needs an engine nobody has touched yet: unlock only acts once. */
async function engine() {
  vi.resetModules();
  const { KcSfx } = await import("./kcSfx");
  return { KcSfx, bgm: vi.spyOn(KcSfx, "bgm") };
}

it("starts the music on the first tap", async () => {
  const { KcSfx, bgm } = await engine();
  KcSfx.unlock();
  expect(bgm).toHaveBeenCalledWith(true);
});
it("starts no music where only effects are wanted", async () => {
  const { KcSfx, bgm } = await engine();
  KcSfx.setEffectsOnly(true);
  KcSfx.unlock();
  expect(bgm).not.toHaveBeenCalled();
});
