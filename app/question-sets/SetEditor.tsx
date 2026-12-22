"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import base from "@/app/game-maker/GameMaker.module.css";
import { insertPasted } from "@/lib/activitySets/insertPasted";
import { SAMPLE_SETS, sampleToItems, type SampleSet } from "@/lib/activitySets/samples";
import { createItemId } from "@/lib/activitySets/storage";
import type { TemplateId } from "@/lib/activitySets/types";
import { getXlsx } from "@/lib/excel/getXlsx";
import { KcSfx } from "@/lib/kcSfx";
import { answerColumn, fillAnswers, readPaste, rowsFromSheet, type Pair } from "@/lib/library/paste";
import { canSwap, type CreateInput, type SetPatch } from "@/lib/library/reducers";
import {
  DEFAULT_LABEL_A,
  DEFAULT_LABEL_B,
  DEFAULT_SET_NAME,
  MAX_ANSWER_LENGTH,
  MAX_ITEMS,
  MAX_NAME_LENGTH,
  MAX_QUESTION_LENGTH,
  normalizeItems,
} from "@/lib/library/storage";
import type { LibraryItem, LibrarySet } from "@/lib/library/types";
import styles from "./SetEditor.module.css";

export type SaveState = "draft" | "saved" | "failed";

type Props = {
  /** The stored set, or undefined for a new one not saved yet. */
  set: LibrarySet | undefined;
  /** The game the teacher came from, remembered as the set's game. */
  forGame: TemplateId | null;
  saveState: SaveState;
  createError: string | null;
  onCreate(input: CreateInput): string | null;
  onUpdate(id: string, patch: SetPatch): void;
  onSwap(id: string): void;
  /** Buttons beside the set's name. */
  actions?: ReactNode;
  /** Shown under the rows: what this set can be played with. */
  children?: ReactNode;
};

type Row = LibraryItem;
type AddResult = { added: number; dropped: number } | { message: string };

const SAVE_NOTE: Record<SaveState, string> = {
  draft: "จะเริ่มบันทึกเมื่อใส่ข้อแรก",
  saved: "บันทึกแล้ว ✓",
  failed: "บันทึกในเครื่องนี้ไม่ได้ พื้นที่เบราว์เซอร์อาจเต็ม",
};

const blankRow = (): Row => ({ id: createItemId(), a: "", b: "" });
const blankRows = (): Row[] => [blankRow(), blankRow(), blankRow()];
const isBlank = (row: Row) => !row.a.trim() && !row.b.trim();

function rowsFromSet(set: LibrarySet): Row[] {
  return set.items.length ? set.items.map((item) => ({ ...item })) : blankRows();
}

const sameItems = (x: readonly LibraryItem[], y: readonly LibraryItem[]) => JSON.stringify(x) === JSON.stringify(y);

/** The first earlier row each row repeats, keyed by row id. */
function duplicateOf(rows: Row[]): Map<string, number> {
  const seen = new Map<string, number>();
  const dupes = new Map<string, number>();
  rows.forEach((row, index) => {
    if (!row.a.trim()) return;
    const key = `${row.a.trim().replace(/\s+/g, " ")}\u0000${row.b.trim().replace(/\s+/g, " ")}`;
    const first = seen.get(key);
    if (first === undefined) seen.set(key, index + 1);
    else dupes.set(row.id, first);
  });
  return dupes;
}

/**
 * The one place questions are written, for every game. An answer is optional.
 * It keeps its own rows, so a half-typed one never vanishes; the store
 * receives the rows that have a question. Rows are read back from the store
 * when another set is opened, or when this one was changed elsewhere (another
 * tab, or a newer copy from the account).
 */
export default function SetEditor({
  set,
  forGame,
  saveState,
  createError,
  onCreate,
  onUpdate,
  onSwap,
  actions,
  children,
}: Props) {
  const uid = useId();
  const [rows, setRows] = useState<Row[]>(() => (set ? rowsFromSet(set) : blankRows()));
  const [name, setName] = useState(set?.name ?? "");
  const [labels, setLabels] = useState({ a: set?.labelA ?? DEFAULT_LABEL_A, b: set?.labelB ?? DEFAULT_LABEL_B });
  const [syncedId, setSyncedId] = useState(set?.id);
  const [syncedItems, setSyncedItems] = useState(set?.items);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  /** The pasted lines hold " = " or " - ": ask before splitting there. */
  const [asking, setAsking] = useState(false);
  const [addResult, setAddResult] = useState<AddResult | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  /** Field to focus after the next render (a row added by + or Enter). */
  const focusTarget = useRef<string | null>(null);

  function show(next: LibrarySet | undefined) {
    setRows(next ? rowsFromSet(next) : blankRows());
    setName(next?.name ?? "");
    setLabels({ a: next?.labelA ?? DEFAULT_LABEL_A, b: next?.labelB ?? DEFAULT_LABEL_B });
  }

  if (set?.id !== syncedId) {
    setSyncedId(set?.id);
    setSyncedItems(set?.items);
    // The set this editor just created is already what is on screen.
    if (!set || set.id !== createdId) {
      show(set);
      setCreatedId(null);
      setPasteOpen(false);
      setPasteText("");
      setAsking(false);
      setAddResult(null);
    }
  } else if (set && set.items !== syncedItems) {
    setSyncedItems(set.items);
    if (!sameItems(set.items, normalizeItems(rows))) show(set);
  }

  const setId = set?.id ?? createdId;

  useEffect(() => {
    if (!focusTarget.current) return;
    focusField(focusTarget.current);
    focusTarget.current = null;
  });

  function focusField(target: string) {
    listRef.current?.querySelector<HTMLElement>(`[data-focus="${target}"]`)?.focus();
  }

  const items = normalizeItems(rows);
  const dupes = duplicateOf(rows);
  const answered = items.some((item) => item.b);
  const swappable = canSwap(rows.filter((row) => !isBlank(row)));

  /** Saves the rows; the first question turns a draft into a stored set. */
  function persist(nextRows: Row[]) {
    setRows(nextRows);
    const nextItems = normalizeItems(nextRows);
    if (setId) {
      onUpdate(setId, { items: nextItems });
      return;
    }
    if (nextItems.length) create(nextItems, name, labels);
  }

  function create(nextItems: LibraryItem[], nextName: string, nextLabels: { a: string; b: string }) {
    const id = onCreate({
      name: nextName.trim() || undefined,
      items: nextItems,
      labelA: nextLabels.a,
      labelB: nextLabels.b,
      ...(forGame && { lastTemplate: forGame }),
    });
    if (id) setCreatedId(id);
  }

  function updateRow(id: string, side: "a" | "b", value: string) {
    persist(rows.map((row) => (row.id === id ? { ...row, [side]: value } : row)));
  }

  function removeRow(id: string) {
    const next = rows.filter((row) => row.id !== id);
    persist(next.length ? next : [blankRow()]);
  }

  function addRow() {
    if (rows.length >= MAX_ITEMS) return;
    const row = blankRow();
    setRows([...rows, row]);
    focusTarget.current = `${row.id}-a`;
  }

  function changeName(value: string) {
    setName(value);
    if (setId) onUpdate(setId, { name: value });
  }

  function swap() {
    if (!swappable) return;
    KcSfx.play("click");
    setLabels({ a: labels.b, b: labels.a });
    // A wrong choice belongs to the old answer side, so swapping drops it.
    setRows(rows.map((row) => ({ id: row.id, a: row.b, b: row.a })));
    if (setId) onSwap(setId);
  }

  /** Adds pairs at an empty row, or at the end, dropping blank filler rows. */
  function addPairs(pairs: Pair[], atRowId?: string) {
    const at = atRowId ? rows.findIndex((row) => row.id === atRowId) : -1;
    const { rows: next, added, dropped } = insertPasted(
      rows,
      at,
      pairs.map((pair) => ({ id: createItemId(), ...pair })),
      { a: MAX_QUESTION_LENGTH, b: MAX_ANSWER_LENGTH },
    );
    setAddResult({ added, dropped });
    if (added) {
      KcSfx.play("pop");
      persist(next);
    }
  }

  function addPasteText(split?: boolean) {
    const read = readPaste(pasteText, split);
    if (read.unsure) {
      setAsking(true);
      return;
    }
    setAsking(false);
    if (!read.items.length) {
      setAddResult({ message: "ไม่พบคำถามในข้อความที่วาง" });
      return;
    }
    addPairs(read.items);
    setPasteText("");
  }

  function onRowPaste(event: ClipboardEvent<HTMLElement>, rowId: string, side: "a" | "b") {
    const text = event.clipboardData.getData("text");
    // A single cell pastes as usual; a block from a spreadsheet becomes rows.
    if (!/[\t\n]/.test(text.trim())) return;
    event.preventDefault();
    const answers = side === "b" ? answerColumn(text) : null;
    if (answers) {
      const at = rows.findIndex((row) => row.id === rowId);
      const { rows: next, filled, dropped } = fillAnswers(rows, at, answers, createItemId);
      setAddResult({
        message: `ใส่คำตอบแล้ว ${filled} ข้อ${dropped ? ` เกินจำนวนที่ใส่ได้ ${dropped} ข้อ` : ""}`,
      });
      KcSfx.play("pop");
      persist(next);
      return;
    }
    const read = readPaste(text);
    if (!read.unsure) {
      addPairs(read.items, rowId);
      return;
    }
    setPasteOpen(true);
    setPasteText(text);
    setAsking(true);
  }

  async function importExcel(file: File) {
    try {
      const XLSX = await getXlsx();
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const pairs = rowsFromSheet(XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false }));
      if (pairs.length) addPairs(pairs);
      else setAddResult({ message: "ไม่พบคำถามในคอลัมน์ A" });
    } catch {
      setAddResult({ message: "อ่านไฟล์ไม่สำเร็จ ลองใช้ไฟล์ .xlsx หรือวางข้อความแทน" });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  /** Enter moves on: question → answer → the next question. */
  function onEnter(event: ReactKeyboardEvent<HTMLElement>, next: () => void) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    next();
  }

  function applySample(sample: SampleSet) {
    KcSfx.play("pop");
    const sampleItems = sampleToItems(sample);
    setRows(sampleItems);
    setName(sample.name);
    setLabels({ a: sample.labelA, b: sample.labelB });
    setAddResult(null);
    if (setId) onUpdate(setId, { name: sample.name, items: sampleItems, labelA: sample.labelA, labelB: sample.labelB });
    else create(sampleItems, sample.name, { a: sample.labelA, b: sample.labelB });
  }

  const preview = (split: boolean) => (
    <ul>
      {readPaste(pasteText, split)
        .items.slice(0, 3)
        .map((item, i) => (
          <li key={i}>
            {item.a}
            {item.b && <span className={styles.answer}> → {item.b}</span>}
          </li>
        ))}
    </ul>
  );

  return (
    <div className={styles.editor}>
      <div className={`${base.panel} ${styles.panel}`}>
        <div className={styles.headRow}>
          <div className={styles.field}>
            <label htmlFor={`${uid}-name`} className={base.label}>
              ชื่อชุด
            </label>
            <input
              id={`${uid}-name`}
              className={base.input}
              value={name}
              maxLength={MAX_NAME_LENGTH}
              onChange={(event) => changeName(event.target.value)}
              aria-describedby={`${uid}-name-hint`}
              autoComplete="off"
            />
            <p id={`${uid}-name-hint`} className={base.hint}>
              เช่น ผลไม้ ป.4 · เว้นว่างไว้จะใช้ชื่อ “{DEFAULT_SET_NAME}”
            </p>
          </div>
          <div className={styles.side}>
            <p className={styles.saveNote} role="status" data-failed={saveState === "failed" || undefined}>
              {SAVE_NOTE[saveState]}
            </p>
            {actions && <div className={styles.actions}>{actions}</div>}
          </div>
        </div>

        {createError && (
          <p className={base.errorBox} role="alert">
            {createError}
          </p>
        )}

        <div className={styles.rowsHead} aria-hidden="true">
          <span className={styles.rowNumHead}>ข้อ</span>
          <span>{labels.a}</span>
          <span>{labels.b}</span>
          <span className={styles.rowCount}>{items.length} ข้อ</span>
        </div>

        <ol className={styles.rows} ref={listRef}>
          {rows.map((row, index) => {
            const incomplete = !row.a.trim() && Boolean(row.b.trim()) && focusedRow !== row.id;
            const dupe = dupes.get(row.id);
            const msgId = `${uid}-${row.id}-msg`;
            const warn = incomplete || dupe !== undefined;
            return (
              <li
                key={row.id}
                className={styles.row}
                data-warn={warn ? "" : undefined}
                onFocus={() => setFocusedRow(row.id)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) setFocusedRow(null);
                }}
              >
                <span className={styles.rowNum} aria-hidden="true">
                  {index + 1}
                </span>
                <div className={styles.cell}>
                  <label htmlFor={`${uid}-${row.id}-a`} className={styles.cellLabel}>
                    {labels.a} <span className={base.srOnly}>ข้อ {index + 1}</span>
                  </label>
                  <textarea
                    id={`${uid}-${row.id}-a`}
                    data-focus={`${row.id}-a`}
                    className={`${base.input} ${styles.question}`}
                    rows={1}
                    value={row.a}
                    maxLength={MAX_QUESTION_LENGTH}
                    aria-invalid={warn || undefined}
                    aria-describedby={warn ? msgId : undefined}
                    onChange={(event) => updateRow(row.id, "a", event.target.value)}
                    onPaste={(event) => onRowPaste(event, row.id, "a")}
                    onKeyDown={(event) => onEnter(event, () => focusField(`${row.id}-b`))}
                  />
                </div>
                <div className={styles.cell}>
                  <label htmlFor={`${uid}-${row.id}-b`} className={styles.cellLabel}>
                    {labels.b} <span className={base.srOnly}>ข้อ {index + 1}</span>
                  </label>
                  <input
                    id={`${uid}-${row.id}-b`}
                    data-focus={`${row.id}-b`}
                    className={base.input}
                    value={row.b}
                    maxLength={MAX_ANSWER_LENGTH}
                    placeholder="ไม่ใส่ก็ได้"
                    autoComplete="off"
                    aria-invalid={warn || undefined}
                    aria-describedby={warn ? msgId : undefined}
                    onChange={(event) => updateRow(row.id, "b", event.target.value)}
                    onPaste={(event) => onRowPaste(event, row.id, "b")}
                    onKeyDown={(event) =>
                      onEnter(event, () => {
                        const next = rows[index + 1];
                        if (next) focusField(`${next.id}-a`);
                        else addRow();
                      })
                    }
                  />
                </div>
                <button
                  type="button"
                  className={`${base.btnIcon} ${styles.remove}`}
                  aria-label={`ลบข้อ ${index + 1}`}
                  onClick={() => removeRow(row.id)}
                >
                  <span aria-hidden="true">×</span>
                </button>
                {warn && (
                  <p id={msgId} className={styles.rowWarn}>
                    {incomplete
                      ? "ข้อนี้ยังไม่มีคำถาม"
                      : `ซ้ำกับข้อ ${dupe} จะนับเป็นข้อเดียว`}
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        <div className={styles.rowTools}>
          <button type="button" className={base.btnGhost} onClick={addRow} disabled={rows.length >= MAX_ITEMS}>
            + เพิ่มข้อ
          </button>
          <button
            type="button"
            className={base.btnGhost}
            aria-expanded={pasteOpen}
            aria-controls={`${uid}-paste`}
            onClick={() => setPasteOpen((open) => !open)}
          >
            วางข้อความ
          </button>
          <button type="button" className={base.btnGhost} onClick={() => fileRef.current?.click()}>
            นำเข้า Excel
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className={styles.fileInput}
            aria-label="ไฟล์ Excel: คอลัมน์ A คำถาม คอลัมน์ B คำตอบ"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importExcel(file);
            }}
          />
          {answered && (
            <button
              type="button"
              className={base.btnGhost}
              onClick={swap}
              disabled={!swappable}
              aria-describedby={swappable ? undefined : `${uid}-swap`}
            >
              <span aria-hidden="true">⇄</span> สลับคอลัมน์
            </button>
          )}
        </div>
        {answered && !swappable && (
          <p id={`${uid}-swap`} className={`${base.hint} ${styles.toolHint}`}>
            {items.some((item) => !item.b)
              ? "ใส่คำตอบให้ครบก่อน จึงจะสลับได้"
              : rows.some((row) => !row.a.trim() && row.b.trim())
                ? "มีคำตอบที่ยังไม่มีคำถาม ใส่คำถามก่อน จึงจะสลับได้"
                : `มีคำถามยาวเกิน ${MAX_ANSWER_LENGTH} ตัวอักษร จึงสลับไปเป็นคำตอบไม่ได้`}
          </p>
        )}

        {pasteOpen && (
          <div id={`${uid}-paste`} className={styles.pasteBox}>
            <label htmlFor={`${uid}-paste-text`} className={base.label}>
              วางข้อความ บรรทัดละข้อ
            </label>
            <p id={`${uid}-paste-hint`} className={`${base.hint} ${styles.pasteHint}`}>
              มีแต่คำถามก็ได้ ถ้ามีคำตอบ ให้ก๊อปสองคอลัมน์จาก Excel หรือ Google Sheets หรือพิมพ์คั่นด้วย | เช่น apple | แอปเปิล
            </p>
            <textarea
              id={`${uid}-paste-text`}
              className={`${base.input} ${styles.textarea}`}
              rows={5}
              value={pasteText}
              aria-describedby={`${uid}-paste-hint`}
              onChange={(event) => {
                setPasteText(event.target.value);
                setAsking(false);
              }}
            />
            {asking ? (
              <div role="group" aria-labelledby={`${uid}-ask`}>
                <p id={`${uid}-ask`} className={base.label} role="status">
                  ข้อความมีเครื่องหมาย = หรือ - จะให้แยกเป็นคำตอบไหม
                </p>
                <div className={styles.choice}>
                  <div className={styles.choiceCol}>
                    {preview(true)}
                    <button type="button" className={base.btnSecondary} onClick={() => addPasteText(true)}>
                      แยกคำตอบ
                    </button>
                  </div>
                  <div className={styles.choiceCol}>
                    {preview(false)}
                    <button type="button" className={base.btnSecondary} onClick={() => addPasteText(false)}>
                      ไม่แยก
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.pasteActions}>
                <button
                  type="button"
                  className={base.btnSecondary}
                  disabled={!pasteText.trim()}
                  onClick={() => addPasteText()}
                >
                  เพิ่มเป็นข้อ
                </button>
              </div>
            )}
          </div>
        )}

        {addResult && (
          <p className={styles.pasteResult} role="status">
            {"message" in addResult
              ? addResult.message
              : `เพิ่ม ${addResult.added} ข้อ${addResult.dropped > 0 ? ` · ไม่ได้เพิ่ม ${addResult.dropped} ข้อ เพราะครบ ${MAX_ITEMS} ข้อ` : ""}`}
          </p>
        )}

        {!forGame && rows.every(isBlank) && (
          <div className={styles.samples}>
            <p className={base.label} id={`${uid}-samples`}>
              ยังไม่มีคำถามในใจ เริ่มจากชุดตัวอย่างก็ได้
            </p>
            <div className={styles.sampleList} role="group" aria-labelledby={`${uid}-samples`}>
              {SAMPLE_SETS.map((sample) => (
                <button key={sample.key} type="button" className={base.btnGhost} onClick={() => applySample(sample)}>
                  ใช้ชุดตัวอย่าง “{sample.name}”
                </button>
              ))}
            </div>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
