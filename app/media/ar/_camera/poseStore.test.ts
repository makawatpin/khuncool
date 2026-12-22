import { describe, expect, it } from "vitest";
import { createPoseStore } from "./poseStore";

describe("createPoseStore", () => {
  it("starts empty", () => expect(createPoseStore().get()).toBeNull());
  it("notifies subscribers with each frame and stops after unsubscribe", () => {
    const store = createPoseStore();
    const seen: unknown[] = [];
    const off = store.subscribe(() => seen.push(store.get()));
    const frame = [{ x: 0.5, y: 0.5 }];
    store.set(frame);
    off();
    store.set(null);
    expect(seen).toEqual([frame]);
    expect(store.get()).toBeNull();
  });
});
