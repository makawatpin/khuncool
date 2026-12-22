import { MAX_ANSWER_LENGTH, MAX_ITEMS } from "./storage";
import type { LibraryItem } from "./types";

/** Pasted text and spreadsheet rows → questions, with or without an answer. */
export type Pair = { a: string; b: string; wrong?: string };

/** Between spreadsheet cells, or typed on purpose: always a split. */
const SURE = ["\t", "|"] as const;
/** Also found inside a question ("5 - 3 = ?"), so the teacher decides. */
const MAYBE = [" = ", " - "] as const;

function pair(a: string, b = "", wrong = ""): Pair {
  const answer = b.trim();
  const other = answer ? wrong.trim() : "";
  return other ? { a: a.trim(), b: answer, wrong: other } : { a: a.trim(), b: answer };
}

/**
 * One item per line. Without `split`, a line holding only a "maybe" separator
 * is kept whole and `unsure` says to ask; `split` is the teacher's answer.
 */
export function readPaste(text: string, split?: boolean): { items: Pair[]; unsure: boolean } {
  const items: Pair[] = [];
  let unsure = false;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const sure = SURE.find((s) => line.includes(s));
    const maybe = MAYBE.find((s) => line.includes(s));
    let item: Pair;
    if (sure) {
      const [a, b, ...rest] = line.split(sure);
      item = pair(a, b, rest.join(sure));
    } else if (maybe && split) {
      const at = line.indexOf(maybe);
      item = pair(line.slice(0, at), line.slice(at + maybe.length));
    } else {
      if (maybe && split === undefined) unsure = true;
      item = pair(line);
    }
    if (item.a) items.push(item);
  }
  return { items, unsure };
}

const cell = (value: unknown) => (value === null || value === undefined ? "" : String(value));

/** Column A question, B answer, C an optional wrong choice. */
export function rowsFromSheet(rows: unknown[][]): Pair[] {
  return rows
    .filter(Array.isArray)
    .map((row) => pair(cell(row[0]), cell(row[1]), cell(row[2])))
    .filter((item) => item.a);
}

/** The lines of a single copied column, or null when any line holds two cells. Blank cells keep their place. */
export function answerColumn(text: string): string[] | null {
  if (SURE.some((s) => text.includes(s))) return null;
  return text.replace(/(\r?\n)+$/, "").split(/\r?\n/).map((line) => line.trim());
}

/** Puts a column of answers beside the questions, from row `at` down, as a spreadsheet would. */
export function fillAnswers(
  rows: LibraryItem[],
  at: number,
  answers: string[],
  newId: () => string,
): { rows: LibraryItem[]; filled: number; dropped: number } {
  const next = [...rows];
  let filled = 0;
  let dropped = 0;
  answers.forEach((answer, i) => {
    if (!answer) return;
    const b = answer.slice(0, MAX_ANSWER_LENGTH);
    const index = at + i;
    if (index < next.length) next[index] = { ...next[index], b };
    else if (next.length < MAX_ITEMS) next.push({ id: newId(), a: "", b });
    else {
      dropped++;
      return;
    }
    filled++;
  });
  return { rows: next, filled, dropped };
}
