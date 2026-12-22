import type { Landmark } from "./pose";

/**
 * Latest pose frame, outside React state. usePose writes ~15 frames a second;
 * only components that subscribe re-render, and only when what they derive
 * from the frame (a side, a hint) actually changes.
 */
export type PoseStore = {
  get(): Landmark[] | null;
  set(frame: Landmark[] | null): void;
  subscribe(listener: () => void): () => void;
};

export function createPoseStore(): PoseStore {
  let frame: Landmark[] | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => frame,
    set(next) {
      frame = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
