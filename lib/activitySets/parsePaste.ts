/** Separators tried in order; the first one found on a line splits it. */
const SEPARATORS = ["\t", "|", " = ", " - "] as const;

/**
 * Turns pasted text (spreadsheet cells, "a = b" lists...) into prompt/answer
 * pairs. `skipped` holds 1-based line numbers of non-blank lines that had no
 * separator or an empty side.
 */
export function parsePaste(text: string): {
  items: Array<{ a: string; b: string }>;
  skipped: number[];
} {
  const items: Array<{ a: string; b: string }> = [];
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
    const b = line.slice(at + separator.length).trim();
    if (!a || !b) {
      skipped.push(index + 1);
      return;
    }
    items.push({ a, b });
  });
  return { items, skipped };
}
