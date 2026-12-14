import { loadQuestionSetStore } from "./storage";

const ID_PATTERN = /^qset_[A-Za-z0-9_-]+$/;

/** `?fromSet=qset_…` → the id, or null when absent or not a question-set id. */
export function readFromSetParam(search: string): string | null {
  const value = new URLSearchParams(search).get("fromSet");
  return value && ID_PATTERN.test(value) ? value : null;
}

/** Questions of a stored set, or null when it is not in this browser's library. */
export function questionsForSet(id: string): string[] | null {
  const set = loadQuestionSetStore().sets.find((s) => s.id === id);
  return set ? set.questions : null;
}
