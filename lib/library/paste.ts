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
