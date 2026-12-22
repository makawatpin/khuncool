/** Separators tried in order; the first one found on a line splits it. */
const SEPARATORS = ["\t", "|", " = ", " - "] as const;

/**
 * Turns pasted text (spreadsheet cells, "a = b" lists...) into prompt/answer
 * pairs. `skipped` holds 1-based line numbers of non-blank lines that had no
 * separator or an empty side.
 */
export function parsePaste(text: string): {
  items: Array<{ a: string; b: string; wrong?: string }>;
  skipped: number[];
} {
  const items: Array<{ a: string; b: string; wrong?: string }> = [];
  const skipped: number[] = [];
  text.split("\n").forEach((rawLine, index) => {
    const line = rawLine.replace(/\r$/, "");
    if (!line.trim()) return;
    const separator = SEPARATORS.find((s) => line.includes(s));
    if (!separator) {
      skipped.push(index + 1);
      return;
    }
    const at = line.indexOf(separator);
    const a = line.slice(0, at).trim();
    const rest = line.slice(at + separator.length);
    // A third column, split by the same separator, is an optional distractor.
    const second = rest.indexOf(separator);
    const b = (second >= 0 ? rest.slice(0, second) : rest).trim();
    const wrong = second >= 0 ? rest.slice(second + separator.length).trim() : "";
    if (!a || !b) {
      skipped.push(index + 1);
      return;
    }
    items.push(wrong ? { a, b, wrong } : { a, b });
  });
  return { items, skipped };
}
