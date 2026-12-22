import { loadLibrary } from "@/lib/library/load";
import { questionsOf, resolveSet } from "@/lib/library/storage";

// qset_ and aset_ are ids from the two older libraries; both still open.
const ID_PATTERN = /^(?:qset|aset|set)_[A-Za-z0-9_-]+$/;

/** `?fromSet=set_…` → the id, or null when absent or not a set id. */
export function readFromSetParam(search: string): string | null {
  const value = new URLSearchParams(search).get("fromSet");
  return value && ID_PATTERN.test(value) ? value : null;
}

/** Questions of a stored set, or null when it is not in this browser's library. */
export function questionsForSet(id: string): string[] | null {
  const set = resolveSet(loadLibrary(), id);
  return set ? questionsOf(set) : null;
}
