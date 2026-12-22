"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { insertPasted } from "@/lib/activitySets/insertPasted";
import { parsePaste } from "@/lib/activitySets/parsePaste";
import { SAMPLE_SETS, sampleToItems, type SampleSet } from "@/lib/activitySets/samples";
import {
  DEFAULT_LABEL_A,
  DEFAULT_LABEL_B,
  MAX_ITEMS,
  MAX_NAME_LENGTH,
  MAX_SIDE_LENGTH,
  createItemId,
  normalizeItems,
  rowsToItems,
} from "@/lib/activitySets/storage";
import type { ActivityItem, ActivitySet, TemplateId } from "@/lib/activitySets/types";
import { KcSfx } from "@/lib/kcSfx";
import { MAX_GRAPHEMES, tooLongCount } from "./templates/anagram/anagramModel";
import { liveMissing } from "@/lib/live/content";
import { TEMPLATE_META, missingItems, templateMeta } from "./templates/meta";
import styles from "./GameMaker.module.css";

export type CreateInput = {
  name?: string;
  items: ActivityItem[];
  lastTemplate: TemplateId;
  labelA: string;
  labelB: string;
};

type Patch = Partial<Pick<ActivitySet, "name" | "labelA" | "labelB" | "items">>;

type Props = {
  /** The stored set, or undefined for an unsaved draft (?new=). */
  set: ActivitySet | undefined;
  /** Game picked on the home card; the play button starts with it. */
  template: TemplateId;
  createError: string | null;
  onCreate(input: CreateInput): string | null;
  onUpdate(id: string, patch: Patch): void;
  onSwap(id: string): void;
  onPlay(id: string, template: TemplateId): void;
  /** Opens the live-room setup for this set. */
  onLive(id: string): void;
  onHome(): void;
};

type Row = ActivityItem;
type PasteResult = { added: number; skipped: number[]; dropped: number };

const blankRow = (): Row => ({ id: createItemId(), a: "", b: "" });
const isBlank = (row: Row) => !row.a.trim() && !row.b.trim();
const isComplete = (row: Row) => Boolean(row.a.trim() && row.b.trim());

function rowsFromSet(set: ActivitySet): Row[] {
  return set.items.length ? set.items.map((item) => ({ ...item })) : [blankRow(), blankRow(), blankRow()];
}

/** The first earlier row each complete row repeats, keyed by row id. */
function duplicateOf(rows: Row[]): Map<string, number> {
  const seen = new Map<string, number>();
  const dupes = new Map<string, number>();
  rows.forEach((row, index) => {
    if (!isComplete(row)) return;
    const key = `${row.a.trim().replace(/\s+/g, " ")}\u0000${row.b.trim().replace(/\s+/g, " ")}`;
    const first = seen.get(key);
    if (first === undefined) seen.set(key, index + 1);
    else dupes.set(row.id, first);
  });
  return dupes;
}

/**
 * The one editor for every game. It keeps its own rows, incomplete ones
 * included, so a half-typed row never vanishes; the store only ever receives
 * the rows it keeps (both sides filled). Rows are reloaded from the store
 * only when the set id changes.
 */
export default function SetEditor({
  set,
  template,
  createError,
  onCreate,
  onUpdate,
  onSwap,
  onPlay,
  onLive,
  onHome,
}: Props) {
  const uid = useId();
  const [rows, setRows] = useState<Row[]>(() =>
    set ? rowsFromSet(set) : [blankRow(), blankRow(), blankRow()],
  );
  const [name, setName] = useState(set?.name ?? "");
  const [labels, setLabels] = useState({
    a: set?.labelA ?? DEFAULT_LABEL_A,
    b: set?.labelB ?? DEFAULT_LABEL_B,
  });
  const [chosen, setChosen] = useState<TemplateId>(set?.lastTemplate ?? template);
  const [syncedId, setSyncedId] = useState(set?.id);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteResult, setPasteResult] = useState<PasteResult | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  /** Input to focus after the next render (a row added by + or Enter). */
  const focusTarget = useRef<string | null>(null);

  // Re-sync from the store only when the set itself changes, never while the
  // teacher types. The set this editor just created from its draft is already
  // what is on screen, so it is adopted without reloading the rows.
  if (set?.id !== syncedId) {
    setSyncedId(set?.id);
    if (set && set.id !== createdId) {
      setRows(rowsFromSet(set));
      setName(set.name);
      setLabels({ a: set.labelA, b: set.labelB });
      setChosen(set.lastTemplate ?? template);
      setPasteResult(null);
    }
  }

  const setId = set?.id ?? createdId;

  useEffect(() => {
    if (!focusTarget.current) return;
    listRef.current?.querySelector<HTMLInputElement>(`[data-focus="${focusTarget.current}"]`)?.focus();
    focusTarget.current = null;
  });

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (event.type === "pointerdown" && menuRef.current?.contains(event.target as Node)) return;
      setMenuOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  const validItems = normalizeItems(rows);
  const previewSet: ActivitySet = {
    id: setId ?? "draft",
    name,
    labelA: labels.a,
    labelB: labels.b,
    items: validItems,
    createdAt: 0,
    updatedAt: 0,
    templateConfig: {},
  };
  const dupes = duplicateOf(rows);
  const anagramSide = set?.templateConfig.anagram?.side === "b" ? "b" : "a";
  const tooLong = tooLongCount(validItems, anagramSide);
  const hasContent = rows.some((row) => !isBlank(row));

  /** Saves rows (and creates the set from the draft on its first complete row). */
  function persist(nextRows: Row[], nextName = name, nextLabels = labels) {
    setRows(nextRows);
    const items = rowsToItems(nextRows);
    if (setId) {
      onUpdate(setId, { items });
      return;
    }
    if (!nextRows.some(isComplete)) return;
    const id = onCreate({
      name: nextName.trim() || undefined,
      items,
      lastTemplate: chosen,
      labelA: nextLabels.a,
      labelB: nextLabels.b,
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
    persist([...rows, row]);
    focusTarget.current = `${row.id}-a`;
  }

  function changeName(value: string) {
    setName(value);
    if (setId) onUpdate(setId, { name: value });
  }

  function swap() {
    KcSfx.play("click");
    const nextLabels = { a: labels.b, b: labels.a };
    const nextRows = rows.map((row) => ({ ...row, a: row.b, b: row.a }));
    setLabels(nextLabels);
    setRows(nextRows);
    if (setId) onSwap(setId);
  }

  /** Inserts pasted pairs at `atRowId` (when that row is empty) or at the end,
   *  dropping the empty filler rows around them. */
  function applyPaste(text: string, atRowId?: string) {
    const parsed = parsePaste(text);
    const pasted = parsed.items.map((pair) => ({ id: createItemId(), ...pair }));
    const at = atRowId ? rows.findIndex((row) => row.id === atRowId) : -1;
    const { rows: next, added, dropped } = insertPasted(rows, at, pasted);
    setPasteResult({ added, skipped: parsed.skipped, dropped });
    if (pasted.length) {
      KcSfx.play("pop");
      persist(next.length ? next : [blankRow()]);
    }
    return pasted.length;
  }

  function onRowPaste(event: ClipboardEvent<HTMLInputElement>, rowId: string) {
    const text = event.clipboardData.getData("text");
    // A single cell pastes as usual; a block from a spreadsheet becomes rows.
    if (!/[\t\n]/.test(text.trim())) return;
    event.preventDefault();
    applyPaste(text, rowId);
  }

  function onAnswerKey(event: ReactKeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    const next = rows[index + 1];
    if (next) listRef.current?.querySelector<HTMLInputElement>(`[data-focus="${next.id}-a"]`)?.focus();
    else addRow();
  }

  function applySample(sample: SampleSet) {
    KcSfx.play("pop");
    const items = sampleToItems(sample);
    setRows(items);
    setName(sample.name);
    setLabels({ a: sample.labelA, b: sample.labelB });
    setPasteResult(null);
    if (setId) {
      onUpdate(setId, { name: sample.name, items, labelA: sample.labelA, labelB: sample.labelB });
      return;
    }
    const id = onCreate({
      name: sample.name,
      items,
      lastTemplate: chosen,
      labelA: sample.labelA,
      labelB: sample.labelB,
    });
    if (id) setCreatedId(id);
  }

  function play(id: TemplateId) {
    if (!setId || missingItems(id, previewSet) > 0) return;
    KcSfx.play("click");
    setChosen(id);
    setMenuOpen(false);
    onPlay(setId, id);
  }

  const chosenMeta = templateMeta(chosen);
  const chosenMissing = missingItems(chosen, previewSet);
  const others = TEMPLATE_META.filter((t) => t.id !== chosen);

  return (
    <div className={styles.editor}>
      <div className={styles.editorTop}>
        <button type="button" className={styles.btnBack} onClick={onHome}>
          <span aria-hidden="true">‹</span> เกมทั้งหมด
        </button>
        <p className={styles.saveNote} role="status">
          {setId ? "บันทึกในเครื่องนี้อัตโนมัติ" : "จะเริ่มบันทึกเมื่อกรอกข้อแรกครบสองช่อง"}
        </p>
      </div>

      <div className={styles.panel}>
        <div className={styles.headRow}>
          <div className={styles.field}>
            <label htmlFor={`${uid}-name`} className={styles.label}>
              ชื่อชุด
            </label>
            <input
              id={`${uid}-name`}
              className={styles.input}
              value={name}
              maxLength={MAX_NAME_LENGTH}
              onChange={(event) => changeName(event.target.value)}
              aria-describedby={`${uid}-name-hint`}
              autoComplete="off"
            />
            <p id={`${uid}-name-hint`} className={styles.hint}>
              เช่น ผลไม้ ป.4 · เว้นว่างไว้จะใช้ชื่อ “ชุดกิจกรรมใหม่”
            </p>
          </div>

          <div className={styles.playGroup}>
            <button
              type="button"
              className={styles.btnPlay}
              aria-disabled={chosenMissing > 0 || !setId}
              aria-describedby={chosenMissing > 0 ? `${uid}-need` : undefined}
              onClick={() => play(chosen)}
            >
              เล่น “{chosenMeta.name}” <span aria-hidden="true">▸</span>
            </button>
            {setId && liveMissing("quiz", previewSet.items) === 0 && (
              <button type="button" className={styles.btnGhost} onClick={() => onLive(setId)}>
                <span aria-hidden="true">📱</span> เล่นสด
              </button>
            )}
            <div className={styles.menuWrap} ref={menuRef}>
              <button
                type="button"
                className={styles.btnGhost}
                aria-expanded={menuOpen}
                aria-controls={`${uid}-menu`}
                onClick={() => setMenuOpen((open) => !open)}
              >
                เกมอื่น <span aria-hidden="true">▾</span>
              </button>
              {menuOpen && (
                <ul id={`${uid}-menu`} className={styles.menu}>
                  {others.map((t) => {
                    const need = missingItems(t.id, previewSet);
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          className={styles.menuItem}
                          aria-disabled={need > 0}
                          onClick={() => {
                            if (need === 0) {
                              play(t.id);
                              return;
                            }
                            // Not playable yet: make it the play button's game so
                            // the teacher sees how many items it still needs.
                            setChosen(t.id);
                            setMenuOpen(false);
                          }}
                        >
                          <span aria-hidden="true" className={styles.menuIcon}>
                            {t.icon}
                          </span>
                          <span className={styles.menuName}>{t.name}</span>
                          {need > 0 && <span className={styles.need}>ต้องมีอีก {need} ข้อ</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {chosenMissing > 0 && (
              <p id={`${uid}-need`} className={styles.needLine}>
                ต้องมีอีก {chosenMissing} ข้อ
              </p>
            )}
          </div>
        </div>

        {createError && (
          <p className={styles.errorBox} role="alert">
            {createError}
          </p>
        )}

        <div className={styles.rowsHead} aria-hidden="true">
          <span className={styles.rowNumHead}>ข้อ</span>
          <span>{labels.a}</span>
          <span>{labels.b}</span>
          <span className={styles.rowCount}>{validItems.length} ข้อ</span>
        </div>

        <ol className={styles.rows} ref={listRef}>
          {rows.map((row, index) => {
            const incomplete = !isComplete(row) && !isBlank(row) && focusedRow !== row.id;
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
                    {labels.a} <span className={styles.srOnly}>ข้อ {index + 1}</span>
                  </label>
                  <input
                    id={`${uid}-${row.id}-a`}
                    data-focus={`${row.id}-a`}
                    className={styles.input}
                    value={row.a}
                    maxLength={MAX_SIDE_LENGTH}
                    autoComplete="off"
                    aria-invalid={warn || undefined}
                    aria-describedby={warn ? msgId : undefined}
                    onChange={(event) => updateRow(row.id, "a", event.target.value)}
                    onPaste={(event) => onRowPaste(event, row.id)}
                  />
                </div>
                <div className={styles.cell}>
                  <label htmlFor={`${uid}-${row.id}-b`} className={styles.cellLabel}>
                    {labels.b} <span className={styles.srOnly}>ข้อ {index + 1}</span>
                  </label>
                  <input
                    id={`${uid}-${row.id}-b`}
                    data-focus={`${row.id}-b`}
                    className={styles.input}
                    value={row.b}
                    maxLength={MAX_SIDE_LENGTH}
                    autoComplete="off"
                    aria-invalid={warn || undefined}
                    aria-describedby={warn ? msgId : undefined}
                    onChange={(event) => updateRow(row.id, "b", event.target.value)}
                    onPaste={(event) => onRowPaste(event, row.id)}
                    onKeyDown={(event) => onAnswerKey(event, index)}
                  />
                </div>
                <button
                  type="button"
                  className={styles.btnIcon}
                  aria-label={`ลบข้อ ${index + 1}`}
                  onClick={() => removeRow(row.id)}
                >
                  <span aria-hidden="true">×</span>
                </button>
                {warn && (
                  <p id={msgId} className={styles.rowWarn}>
                    {incomplete
                      ? "แถวนี้ยังไม่ครบ กรอกให้ครบสองช่องจึงจะนับเป็นข้อ"
                      : `ซ้ำกับข้อ ${dupe} จะนับเป็นข้อเดียว`}
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        {tooLong > 0 && (
          <p className={styles.hint}>
            ข้อที่ยาวเกิน {MAX_GRAPHEMES} ตัวจะถูกข้ามในเกมเรียงตัวอักษร ({tooLong} ข้อ)
          </p>
        )}

        <div className={styles.rowTools}>
          <button type="button" className={styles.btnGhost} onClick={addRow} disabled={rows.length >= MAX_ITEMS}>
            + เพิ่มข้อ
          </button>
          <button
            type="button"
            className={styles.btnGhost}
            aria-expanded={pasteOpen}
            aria-controls={`${uid}-paste`}
            onClick={() => setPasteOpen((open) => !open)}
          >
            วางจาก Excel / ข้อความ
          </button>
          <button type="button" className={styles.btnGhost} onClick={swap}>
            <span aria-hidden="true">⇄</span> สลับคอลัมน์
          </button>
        </div>

        {pasteOpen && (
          <div id={`${uid}-paste`} className={styles.pasteBox}>
            <label htmlFor={`${uid}-paste-text`} className={styles.label}>
              วางข้อความ บรรทัดละข้อ
            </label>
            <p id={`${uid}-paste-hint`} className={styles.hint}>
              ก๊อปสองคอลัมน์จาก Excel หรือ Google Sheets มาวางได้เลย หรือพิมพ์คั่นด้วย | หรือ = เช่น apple = แอปเปิล
            </p>
            <textarea
              id={`${uid}-paste-text`}
              className={styles.textarea}
              rows={5}
              value={pasteText}
              aria-describedby={`${uid}-paste-hint`}
              onChange={(event) => setPasteText(event.target.value)}
            />
            <div className={styles.pasteActions}>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={!pasteText.trim()}
                onClick={() => {
                  if (applyPaste(pasteText) > 0) setPasteText("");
                }}
              >
                เพิ่มเป็นข้อ
              </button>
            </div>
          </div>
        )}

        {pasteResult && (
          <p className={styles.pasteResult} role="status">
            เพิ่ม {pasteResult.added} ข้อ
            {pasteResult.dropped > 0 && ` · ไม่ได้เพิ่ม ${pasteResult.dropped} ข้อ เพราะครบ ${MAX_ITEMS} ข้อ`}
            {pasteResult.skipped.length > 0 &&
              ` · ข้าม ${pasteResult.skipped.length} บรรทัด (บรรทัดที่ ${pasteResult.skipped.join(", ")}) เพราะไม่มีตัวคั่นหรือมีช่องว่าง`}
          </p>
        )}

        {!hasContent && (
          <div className={styles.samples}>
            <p className={styles.label} id={`${uid}-samples`}>
              ยังไม่มีคำในใจ ลองกับชุดตัวอย่างก่อนก็ได้
            </p>
            <div className={styles.sampleList} role="group" aria-labelledby={`${uid}-samples`}>
              {SAMPLE_SETS.map((sample) => (
                <button key={sample.key} type="button" className={styles.btnGhost} onClick={() => applySample(sample)}>
                  ใช้ชุดตัวอย่าง “{sample.name}”
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
