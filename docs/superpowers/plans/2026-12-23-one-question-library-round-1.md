# One Question Library, Round 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One library of question sets (answers optional) edited at ห้องของฉัน → ชุดคำถาม, with every existing set moved in and every game reading from it.

**Architecture:** A new `lib/library/` store in its own localStorage/cloud slot replaces `questionSets` and `activitySets`, which become read-only sources for a repeatable import. A `LibrarySet` stays structurally compatible with `ActivitySet`, so games keep their props and are fed filtered items. The pair editor moves from `/game-maker` to `/question-sets`; the game maker keeps picking and playing.

**Tech Stack:** Next.js 16 app router, React 19, TypeScript, Tailwind 4 + CSS modules, vitest (node env), Supabase `kc_state` JSONB via `useCloudSync`.

**Spec:** `docs/superpowers/specs/2026-12-23-one-question-library-design.md`

## Global Constraints

- localStorage key `khuncool.library.v1`, cloud key `library`, teacher-facing name "ชุดคำถาม". No Supabase migration.
- Limits: 100 sets, 200 items per set, question 300 characters, answer 120. Imports may exceed 100 sets and are never cut; only creating is blocked.
- The legacy slots (`khuncool.questionsets.v1`, `khuncool.activitysets.v1`) are never written or deleted. Both stay in `SYNCED_LOCAL_KEYS`, because `lib/deviceAccount.ts` uses that map when a device changes account.
- Importing and choosing a set are not edits: neither pushes to the cloud. One exception: when a legacy slot is marked `khuncool.__dirty.<key>`, its sets never reached the account, so the import counts as an edit.
- Guests can create, edit and play everything on the projector. Only share links and live rooms need sign-in.
- Links rendered inside `/app` stay under `/app`.
- Answers never go into a share link.
- Round 1 ships as one release: Tasks 1–8 are committed separately on `main` and pushed together after Task 8.
- Stage only files named in the task. The tree holds unrelated promo work.
- Round 2, not here: opening Balloon Darts, Team Obby and the AR games from a set, the shared picker in them, and the site-wide wording sweep.

## Review Focus

1. **Library slot holds broken JSON** → the raw text is kept under `khuncool.library.v1.corrupt` and legacy sets are imported again, not a silent empty library. (Task 2)
2. **Swapping columns while some answers are blank** → nothing changes; a swap would turn questions into blank rows that get dropped. (Task 1)
3. **Library open in two tabs** → an edit in one is not overwritten by the other's older copy. (Task 3)
4. **Browser storage full or blocked** → the editor says it could not save instead of "บันทึกแล้ว ✓". (Tasks 2, 5)
5. **Copy arrives from the account after its twin was imported from this device** → still one set, and old links still open it. (Task 2)

## File Map

| File | Responsibility |
|---|---|
| `lib/library/types.ts`, `storage.ts`, `reducers.ts` | Shape, limits, load/save, pure edits |
| `lib/library/importLegacy.ts` | Pure import from both legacy stores |
| `lib/library/useLibrary.ts` | React state, cloud sync, cross-tab refresh |
| `lib/library/paste.ts` | Pasted text and Excel rows → pairs |
| `lib/library/games.ts` | Games that open from a set: URLs and readiness |
| `app/question-sets/setsView.ts` | Query string ↔ screen |
| `app/question-sets/QuestionSetsApp.tsx`, `SetEditor.tsx`, `PlayWith.tsx` | List, editor, "เล่นชุดนี้กับ" |

---

### Task 1: Library types, normalizing and reducers

**Files:**
- Create: `lib/library/types.ts`, `lib/library/storage.ts`, `lib/library/reducers.ts`
- Test: `lib/library/storage.test.ts`, `lib/library/reducers.test.ts`

**Interfaces:**
- Consumes: `ActivityItem`, `ActivitySet`, `TemplateId` from `lib/activitySets/types`.
- Produces:

```ts
// types.ts
export type LibraryItem = ActivityItem; // b === "" means no answer
export type LibrarySet = Omit<ActivitySet, "questionSetId">;
export type LibraryStore = {
  version: 1;
  activeSetId: string | null;
  sets: LibrarySet[];
  imported: Record<string, string>; // legacy id → library id, kept after a delete
};
// storage.ts
export const LIBRARY_STORAGE_KEY = "khuncool.library.v1";
export const MAX_LIBRARY_SETS = 100, MAX_ITEMS = 200, MAX_QUESTION_LENGTH = 300, MAX_ANSWER_LENGTH = 120;
export const EMPTY_LIBRARY: LibraryStore;
export function createLibrarySetId(): string;                       // "set_" + token
export function normalizeItems(items: readonly LibraryItem[]): LibraryItem[];
export function sanitizeLibrary(value: unknown): LibraryStore | null;
export function questionsOf(set: Pick<LibrarySet, "items">): string[];      // unique `a`
export function answeredOf(set: Pick<LibrarySet, "items">): LibraryItem[];  // items with `b`
// reducers.ts: addSet, patchSet, setTemplateConfig, removeSet, swapSides, setActive
// Same signatures as lib/activitySets/reducers.ts over LibraryStore. addSet's input also takes labelA/labelB.
```

- [ ] **Step 1: Write the failing tests**

```ts
// storage.test.ts
const it_ = (a: string, b = "", id = a + b) => ({ id, a, b });
it("keeps a question that has no answer", () =>
  expect(normalizeItems([it_("ทำไมฟ้าสีฟ้า")])).toEqual([it_("ทำไมฟ้าสีฟ้า")]));
it("drops a row with only an answer", () => expect(normalizeItems([it_("", "แมว")])).toEqual([]));
it("drops a repeated pair but keeps the same question with another answer", () =>
  expect(normalizeItems([it_("cat", "แมว"), it_("cat", "แมว", "x"), it_("cat")])).toHaveLength(2));
it("cuts questions at 300 and answers at 120", () => {
  const [only] = normalizeItems([it_("ก".repeat(400), "ข".repeat(400))]);
  expect([only.a.length, only.b.length]).toEqual([300, 120]);
});
it("ignores `wrong` when there is no answer", () =>
  expect("wrong" in normalizeItems([{ ...it_("q"), wrong: "x" }])[0]).toBe(false));
it("round-trips unanswered items and never cuts sets over the limit", () => {
  const sets = Array.from({ length: 130 }, (_, i) => ({ id: `s${i}`, name: "n", items: [it_("q")] }));
  const out = sanitizeLibrary(JSON.parse(JSON.stringify({ version: 1, sets, imported: { old: "s1" } })));
  expect(out?.sets).toHaveLength(130);
  expect(out?.sets[0].items[0]).toMatchObject({ a: "q", b: "" });
  expect(out?.imported).toEqual({ old: "s1" });
});
it("rejects other versions", () => expect(sanitizeLibrary({ version: 2, sets: [] })).toBeNull());
it("splits questions and answered items", () => {
  const set = { items: [it_("cat", "แมว"), it_("cat", "เหมียว"), it_("why")] };
  expect(questionsOf(set)).toEqual(["cat", "why"]);
  expect(answeredOf(set)).toHaveLength(2);
});
// reducers.test.ts
it("refuses a new set at 100", () => { /* addSet on a store of 100 → id null, same store reference */ });
it("does not swap while an answer is blank", () => {
  const { store, id } = addSet(EMPTY_LIBRARY, { items: [it_("a", "b"), it_("q")] }, 1);
  expect(swapSides(store, id!)).toBe(store);
});
it("returns the same store when patching or configuring an unknown id", () => {
  expect(patchSet(EMPTY_LIBRARY, "nope", { name: "x" }, 1)).toBe(EMPTY_LIBRARY);
  expect(setTemplateConfig(EMPTY_LIBRARY, "nope", "quiz", {})).toBe(EMPTY_LIBRARY);
});
it("keeps `imported` when a set is removed and moves activeSetId on", () => {
  const store = { ...EMPTY_LIBRARY, imported: { old: "s1" }, activeSetId: "s1", sets: [/* s1, s2 */] };
  const next = removeSet(store, "s1");
  expect(next.imported).toEqual({ old: "s1" });
  expect(next.activeSetId).toBe("s2");
});
```

Fill the two commented fixtures with literal sets of the shape in `reducers.test.ts` under `lib/activitySets`.

- [ ] **Step 2: Run** `npx vitest run lib/library`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement** the signatures above. Default set name is "ชุดคำถามใหม่", default labels "คำถาม / คำศัพท์" and "คำตอบ". A repeated pair is the same trimmed `a` and `b`.
- [ ] **Step 4: Run** `npx vitest run lib/library`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(library): question sets with optional answers`

---

### Task 2: Import legacy sets, load and save

**Files:**
- Create: `lib/library/importLegacy.ts`
- Modify: `lib/library/storage.ts`, `lib/questionSets/fromSet.ts`
- Test: `lib/library/importLegacy.test.ts`, `lib/library/storage.test.ts`, `lib/questionSets/fromSet.test.ts`

**Interfaces:**
- Consumes: Task 1; `sanitizeQuestionSetStore`, `sanitizeActivitySetStore` and both legacy storage keys.
- Produces:

```ts
export type LegacySources = {
  questions: QuestionSetStore[];
  activities: ActivitySetStore[];
  mysteryQuestions?: string[]; // only when no legacy question-set slot exists
};
export function importLegacy(library: LibraryStore, sources: LegacySources): LibraryStore; // same reference when nothing is new
export function parseLegacy(q: unknown, a: unknown): LegacySources;       // sanitizes, skips null
export const MYSTERY_SEED_ID = "qset_mystery-board";
// storage.ts
export function loadLibrary(): LibraryStore;             // read, import this device's legacy slots, save if changed
export function saveLibrary(store: LibraryStore): boolean; // false when the browser refused
export function resolveSet(store: LibraryStore, id: string): LibrarySet | null; // by id, then through `imported`
```

- [ ] **Step 1: Write the failing tests**

```ts
// importLegacy.test.ts: q(id, questions, updatedAt=1), a(id, pairs, questionSetId?, updatedAt=1) build one-set stores
it("imports both kinds with their ids and nothing lost", () => {
  const out = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["5 - 3 = ?"])], activities: [a("aset_1", [["cat", "แมว"]])] });
  expect(out.sets.map((s) => s.id).sort()).toEqual(["aset_1", "qset_1"]);
  expect(out.sets.find((s) => s.id === "qset_1")?.items[0]).toMatchObject({ a: "5 - 3 = ?", b: "" });
});
it("changes nothing the second time", () => expect(importLegacy(once, sources)).toBe(once));
it("does not bring back a deleted set", () =>
  expect(importLegacy(removeSet(once, "qset_1"), sources).sets.some((s) => s.id === "qset_1")).toBe(false));
it("merges an unchanged hand-off copy", () => {
  // aset_1 (cat|แมว, questionSetId qset_1) + qset_1 ["cat"]
  expect(out.sets.map((s) => s.id)).toEqual(["aset_1"]);
  expect(out.imported).toMatchObject({ qset_1: "aset_1", aset_1: "aset_1" });
});
it("keeps both when the copy was changed", () => { /* qset_1 ["cat", "new"] → two sets */ });
it("merges a copy whose twin was imported earlier", () => {
  // first import only qset_1 ["cat"], then aset_1 linked to it
  expect(second.sets.map((s) => s.id)).toEqual(["aset_1"]);
  expect(second.imported.qset_1).toBe("aset_1");
});
it("keeps both if the earlier twin has since been given answers", () => { /* patch qset_1 with b, then import aset_1 → two sets */ });
it("uses the newer of two copies with one id", () => { /* updatedAt 5 beats 1 across two sources */ });
it("does not merge sets that only share a name", () => { /* two sets */ });
it("imports past 100 sets", () => { /* 50 + 60 → 110 */ });
it("seeds Mystery Board questions once, under a fixed id", () => { /* id MYSTERY_SEED_ID; second run same reference; skipped when a set has the same questions */ });
// storage.test.ts, with the fake window from fromSet.test.ts
it("loads legacy sets without touching their slots", () => { /* both legacy strings identical before and after loadLibrary() */ });
it("keeps a broken slot aside and imports again", () => {
  store.set("khuncool.library.v1", "{oops");
  expect(loadLibrary().sets.length).toBeGreaterThan(0);
  expect(store.get("khuncool.library.v1.corrupt")).toBe("{oops");
});
it("reports a refused save", () => { /* setItem throws → saveLibrary returns false */ });
// fromSet.test.ts
it("reads qset_, aset_ and set_ ids", () => { /* each accepted; "../x", "abc", "sample:fruits-en" → null */ });
it("opens an old link through the merged set", () => { /* questionsForSet("qset_1") → questions of aset_1 */ });
```

- [ ] **Step 2: Run** `npx vitest run lib/library lib/questionSets`. Expected: new tests FAIL.
- [ ] **Step 3: Implement.** Order: activities first, then questions. "Unchanged copy" means `normalizeQuestions` of both question lists is equal. A twin already in the library may be merged only while all its answers are blank. `loadLibrary` never calls `loadQuestionSetStore`, because that function writes to the legacy slot; read the raw strings and use `parseLegacy`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(library): import both old set libraries`

---

### Task 3: `useLibrary` with cloud sync

**Files:**
- Create: `lib/library/useLibrary.ts`, `lib/library/legacyCloud.ts`
- Modify: `lib/cloudSyncPolicy.ts` (add `library: "khuncool.library.v1"`), `lib/useCloudSync.ts` (`APP_NAME.library = "ชุดคำถาม"`)
- Test: `lib/library/legacyCloud.test.ts`, `lib/deviceAccount.test.ts`

**Interfaces:**
- Produces:

```ts
// legacyCloud.ts
export async function fetchLegacyCloud(userId: string): Promise<LegacySources | null>; // null on any failure
export function legacyFromRow(data: unknown): LegacySources; // reads data.questionSets and data.activitySets
/** True when either legacy key was dirty. Moves the mark to `khuncool.__dirty.library` and clears the old ones. */
export function takeLegacyDirty(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): boolean;
// useLibrary.ts
export function useLibrary(): {
  store: LibraryStore; hydrated: boolean; saveFailed: boolean; cloudStatus: CloudSyncStatus;
  createSet(input?: Parameters<typeof addSet>[1]): string | null;
  updateSet(id: string, patch: Parameters<typeof patchSet>[2]): void;
  updateTemplateConfig(id: string, template: TemplateId, config: Record<string, unknown>): void;
  removeSet(id: string): void; swapSides(id: string): void; setActiveSet(id: string): void;
};
```

- [ ] **Step 1: Write failing tests:** `legacyFromRow` on a row with both slots, on `null`, and on junk values (`{ questionSets: 5 }` → empty sources). `takeLegacyDirty` with `khuncool.__dirty.questionSets` = "1" returns true, leaves only `khuncool.__dirty.library` = "1", and returns false when called again; with no marks it returns false and writes nothing. In `deviceAccount.test.ts`, add `library` and both legacy keys to the existing account-change case and assert all three are handled the same way.
- [ ] **Step 2: Run** `npx vitest run lib/library lib/deviceAccount.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, starting from `useActivitySets.ts`:
  - Hydrate with `loadLibrary()` on mount and whenever `pulled` changes. After a pull this re-imports local legacy sets the account does not have.
  - After the first hydrate, set `edited` when `takeLegacyDirty(localStorage)` is true. Without this, sets made as a guest before the release would not reach an account created after it, and the old marks would show as unsynced forever.
  - When signed in, call `fetchLegacyCloud` once per user, then `setStore((s) => importLegacy(s, sources))`. This does not set `edited`.
  - Mark `edited` only when the reducer returns a different store reference. Unknown ids must never push. `setActiveSet` never marks `edited`.
  - Write to localStorage only when the store differs from what was last read or written, so opening a page cannot overwrite another tab.
  - On a `storage` event for `LIBRARY_STORAGE_KEY`, replace state with the parsed value, without marking `edited`.
  - `createSet` returns the stored id, or null at 100, as `useActivitySets` does today.
- [ ] **Step 4: Run** the same command plus `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(library): sync the library and pull in old cloud sets`

---

### Task 4: What each game can use

**Files:**
- Create: `lib/library/games.ts`
- Modify: `app/game-maker/templates/meta.ts`, `lib/live/content.ts`, `app/game-maker/live/LiveSetup.tsx`
- Test: `lib/library/games.test.ts`, `app/game-maker/templates/registry.test.ts`, `lib/live/content.test.ts`

**Interfaces:**
- Produces:

```ts
// meta.ts
export const MATCHING_MAX_PROMPT = 120;
export function gameItems(template: TemplateId, set: Pick<LibrarySet, "items">): LibraryItem[];
// missingItems(template, set) keeps its signature and counts gameItems
// games.ts
export type GameId = "random-question" | "mystery-board" | TemplateId | "live";
export type LibraryGame = { id: GameId; name: string; icon: string; group: "teacher" | "auto" };
export const LIBRARY_GAMES: readonly LibraryGame[];
export type Readiness = { ready: boolean; used: number; total: number; note: string };
export function readiness(id: GameId, set: Pick<LibrarySet, "items">): Readiness;
export function gameHref(id: GameId, setId: string, inApp: boolean): string;
```

- [ ] **Step 1: Write the failing tests**

```ts
const mixed = { items: [it_("apple", "แอปเปิล"), it_("banana", "กล้วย"), it_("mango")] };
it("lets teacher-judged games use every question", () =>
  expect(readiness("random-question", mixed)).toEqual({ ready: true, used: 3, total: 3, note: "" }));
it("says how many items an answered game uses", () =>
  expect(readiness("quiz", mixed)).toEqual({ ready: true, used: 2, total: 3, note: "ใช้ 2 จาก 3 ข้อ" }));
it("says what is missing", () =>
  expect(readiness("matching", mixed)).toMatchObject({ ready: false, note: "ต้องมีคำตอบอีก 1 ข้อ" }));
it("asks for a different answer when all are the same", () => {
  const same = { items: [it_("2+2", "4"), it_("1+3", "4")] };
  expect(readiness("quiz", same).note).toBe("ต้องมีคำตอบที่ต่างกันอีก 1 แบบ");
  expect(readiness("live", same).ready).toBe(false);
});
it("asks an empty set for a question", () =>
  expect(readiness("mystery-board", { items: [] }).note).toBe("ต้องมีคำถามอย่างน้อย 1 ข้อ"));
it("does not offer anagram when no side has a 2–14 letter word", () => {
  const long = { items: [it_("อธิบายสิ่งที่เรียนวันนี้ให้เพื่อนฟัง", "คำตอบยาวเกินกว่าจะเรียงได้แน่นอน")] };
  expect(readiness("anagram", long)).toMatchObject({ ready: false, note: "ต้องมีคำที่ยาว 2–14 ตัวอักษร" });
});
it("skips long prompts in matching only", () => {
  const set = { items: [it_("ก".repeat(200), "ข")] };
  expect(gameItems("matching", set)).toHaveLength(0);
  expect(gameItems("quiz", set)).toHaveLength(1);
});
it("builds public and app links", () => {
  expect(gameHref("quiz", "set_1", false)).toBe("/game-maker?set=set_1&play=quiz");
  expect(gameHref("live", "set_1", true)).toBe("/app/game-maker?set=set_1&live=1");
  expect(gameHref("random-question", "set_1", true)).toBe("/app/questions?fromSet=set_1");
});
// content.test.ts
it("accepts a 300-character quiz prompt, not a 301 one; matching stays at 120", () => { /* parseOpenInput */ });
```

- [ ] **Step 2: Run** `npx vitest run lib/library app/game-maker lib/live`. Expected: FAIL.
- [ ] **Step 3: Implement.** `gameItems` starts from `answeredOf`; matching drops prompts over 120; anagram keeps an item when `isPlayableWord` holds for either side, because the game has a side switch. `LiveSetup` uses `gameItems(game, set)` in place of `set.items`, so the count buttons and the request agree. `parseItems` in `content.ts` takes the prompt limit for its game. For the teacher group, `used` and `total` both count `questionsOf`. Order: teacher group `random-question`, `mystery-board`; auto group `quiz`, `matching`, `flashcards`, `anagram`, `live`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(library): say what each game needs from a set`

---

### Task 5: Paste, Excel and the shared editor

**Files:**
- Create: `lib/library/paste.ts`, `app/question-sets/SetEditor.module.css`
- Move: `app/game-maker/SetEditor.tsx` → `app/question-sets/SetEditor.tsx` with its editor-only classes from `GameMaker.module.css`
- Test: `lib/library/paste.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 4.
- Produces:

```ts
export type Pair = { a: string; b: string; wrong?: string };
export function readPaste(text: string, split?: boolean): { items: Pair[]; unsure: boolean };
export function rowsFromSheet(rows: unknown[][]): Pair[]; // A question, B answer, C wrong
// SetEditor.tsx
type SetEditorProps = {
  set: LibrarySet | undefined;          // undefined: unsaved draft
  forGame: TemplateId | null;           // from ?then=
  saveState: "draft" | "saved" | "failed";
  createError: string | null;
  onCreate(input: CreateInput): string | null; onUpdate(id: string, patch: Patch): void; onSwap(id: string): void;
  children?: React.ReactNode;           // PlayWith, below the rows
};
```

- [ ] **Step 1: Write the failing tests**

```ts
it("splits tabs and pipes", () => expect(readPaste("cat\tแมว\ndog|หมา|แมว")).toEqual({
  unsure: false, items: [{ a: "cat", b: "แมว" }, { a: "dog", b: "หมา", wrong: "แมว" }] }));
it("keeps a plain line as a question", () =>
  expect(readPaste("ทำไมฟ้าสีฟ้า")).toEqual({ unsure: false, items: [{ a: "ทำไมฟ้าสีฟ้า", b: "" }] }));
it("does not split = or - until told to", () => {
  expect(readPaste("5 - 3 = ?")).toEqual({ unsure: true, items: [{ a: "5 - 3 = ?", b: "" }] });
  expect(readPaste("apple = แอปเปิล", true).items).toEqual([{ a: "apple", b: "แอปเปิล" }]);
  expect(readPaste("apple = แอปเปิล", false)).toEqual({ unsure: false, items: [{ a: "apple = แอปเปิล", b: "" }] });
});
it("drops lines with an answer but no question", () => expect(readPaste("\tแมว").items).toEqual([]));
it("reads Excel rows, numbers included", () =>
  expect(rowsFromSheet([["2+2", 4], ["ทำไม"], [], [null, "x"]])).toEqual([{ a: "2+2", b: "4" }, { a: "ทำไม", b: "" }]));
```

- [ ] **Step 2: Run** `npx vitest run lib/library/paste.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `paste.ts`.** Run again. Expected: PASS.
- [ ] **Step 4: Move and adapt the editor:**
  - A row is complete with a question alone. A row with only an answer warns "ข้อนี้ยังไม่มีคำถาม".
  - Inputs: question `maxLength` 300, answer 120. Placeholder on the answer: "ไม่ใส่ก็ได้".
  - The draft becomes a set on its first question, not its first full pair.
  - Save note: `draft` "จะเริ่มบันทึกเมื่อใส่ข้อแรก", `saved` "บันทึกแล้ว ✓", `failed` "บันทึกในเครื่องนี้ไม่ได้ พื้นที่เบราว์เซอร์อาจเต็ม".
  - Paste box: when `unsure`, show the first three results both ways with buttons "แยกคำตอบ" and "ไม่แยก"; nothing is added before a choice. A multi-line paste into a cell that is `unsure` opens this box with the text.
  - "นำเข้า Excel" uses `getXlsx` and `rowsFromSheet`, and appends through `insertPasted`. Give `insertPasted` optional `limits: { a: number; b: number }`, default 120/120, and pass 300/120.
  - "⇄ สลับคอลัมน์" is disabled while any question lacks an answer, with the hint "ใส่คำตอบให้ครบก่อน จึงจะสลับได้".
  - Remove the play menu; the parent supplies it as `children`.
- [ ] **Step 5: Run** `npx vitest run lib/library lib/activitySets`. Expected: PASS. `app/game-maker/GameMakerApp.tsx` does not compile until Task 7, so do not commit yet; Tasks 5–7 share the commit in Task 7.

---

### Task 6: The ชุดคำถาม page

**Files:**
- Create: `app/question-sets/setsView.ts`, `app/question-sets/PlayWith.tsx`
- Rewrite: `app/question-sets/QuestionSetsApp.tsx`
- Modify: `app/question-sets/page.tsx`, `app/app/question-sets/page.tsx` (wrap in `<Suspense>`: the app now reads `useSearchParams`)
- Test: `app/question-sets/setsView.test.ts`

**Interfaces:**
- Consumes: `useLibrary`, `SetEditor`, `LIBRARY_GAMES`, `readiness`, `gameHref`.
- Produces:

```ts
export type SetsView = { kind: "list" } | { kind: "new"; then: TemplateId | null } | { kind: "edit"; setId: string; then: TemplateId | null };
export function parseSetsView(params: URLSearchParams): SetsView;
export function setsViewToSearch(view: SetsView): string; // "?new=1&then=matching", "?set=<id>&then=quiz"
```

- [ ] **Step 1: Write failing tests:** round-trip every kind with and without `then`; an unknown `then` becomes null; an id with `&` survives; `""` is the list.
- [ ] **Step 2: Run** `npx vitest run app/question-sets`. Expected: FAIL. Implement `setsView.ts`, run again. Expected: PASS.
- [ ] **Step 3: Build the page:**
  - Desktop: set list left (name, "N ข้อ", "มีคำตอบ M"), editor right. With no `?set=`, desktop shows the active or first set beside the list. Below 1024px the list and the editor are separate screens, and the editor has "‹ ชุดทั้งหมด".
  - After a draft is stored, `router.replace` to `?set=<id>`, keeping `then`, with the `pendingId` pattern in `GameMakerApp.tsx` so typed rows survive.
  - `PlayWith`: headings "ครูถาม ครูตัดสิน" and "เกมตรวจคำตอบให้". A game that is not ready is a disabled button with its note visible as text, not only in a tooltip.
  - With `then`: heading "ใส่คำสำหรับเกม{name}", "‹ เลือกเกมอื่น" to the game maker, a prominent "เล่น{name} ▸", and "ลองเล่นด้วยชุดตัวอย่าง" linking to `/game-maker?set=sample:fruits-en&play=<then>`. Hide the set list.
  - Signed out with `then`: "ไม่ต้องสมัครก็เล่นได้ ชุดนี้เก็บไว้ในเครื่องนี้" under the heading. `SaveScopeNote` always sits at the end of the page.
  - Keep `ShareQuestionSetButton` with `questionsOf(set)`, "ลบชุด" with its confirm, `SyncStatus`, `MineTabs` and the link to `/sets`.
  - At 100 sets, creating shows "มีครบ 100 ชุดแล้ว ลบชุดที่ไม่ใช้ก่อน แล้วลองอีกครั้ง".
  - Unknown `?set=`: "ไม่พบชุดนี้ในเครื่องนี้ อาจถูกลบไปแล้ว หรือบันทึกไว้ในเครื่องอื่น" and a button to the list, only once `hydrated`.
- [ ] **Step 4: Run** `npx eslint app/question-sets lib/library`. Expected: clean.

---

### Task 7: Game maker and the other readers

**Files:**
- Modify: `app/game-maker/{GameMakerApp,HomeView,PlayView}.tsx`, `view.ts`, `routes.ts`, `page.tsx`, `GameMaker.module.css`; `components/QuestionSetPicker.tsx`; `app/media/ar/_setup/useItemSource.ts`; `app/team-obby/TeamObbyApp.tsx`; `app/balloon-darts/BalloonDartsApp.tsx` (only if picker types require it)
- Delete: `app/game-maker/handoff.ts`, `handoff.test.ts`, `lib/questionSets/useQuestionSets.ts`, `lib/activitySets/useActivitySets.ts`
- Test: `app/game-maker/view.test.ts`, `app/game-maker/sampleSet.test.ts`

**Interfaces:**
- Produces: `View` gains `{ kind: "pick"; template: TemplateId }` (`?pick=matching`); `GameMakerRoutes` gains `questionSets` (`/question-sets`, `/app/question-sets`); `sampleSet(id: string, template: TemplateId): LibrarySet | null` in `app/game-maker/sampleSet.ts` for ids `sample:<key>`.

- [ ] **Step 1: Write failing tests:** `pick` round-trips and an unknown template falls back to home; `sampleSet("sample:fruits-en", "quiz")` has 10 items and `lastTemplate: "quiz"`; `sampleSet("sample:nope", "quiz")` and `sampleSet("set_1", "quiz")` are null.
- [ ] **Step 2: Run** `npx vitest run app/game-maker`. Expected: FAIL.
- [ ] **Step 3: Implement the game maker:**
  - Home cards link to `?pick=<template>`. The list heading becomes "ชุดคำถามของฉัน", with เล่นต่อ, เล่นสด and แก้. Deleting lives only on the ชุดคำถาม page.
  - `pick`: lists sets with `readiness` notes, plus "+ สร้างชุดใหม่" and "ลองเล่นด้วยชุดตัวอย่าง". With no sets, `router.replace` to `/question-sets?new=1&then=<template>`, so Back returns to the game cards.
  - `new` and `edit` views `router.replace` to the ชุดคำถาม page, so old links keep working.
  - `play`: pass `{ ...set, items: gameItems(template, set) }`, memoised. For a sample, keep its set and config in component state, never call `updateSet`, hide the hand-off buttons, and make the edit button "ใส่คำของฉันเอง" → `?new=1&then=<template>`.
  - `live` with a sample id shows the not-found message.
  - Hand-off buttons become plain links from `gameHref`, labelled "สุ่มคำถาม" and "ป้ายปริศนา".
- [ ] **Step 4: Move the remaining readers:**
  - `QuestionSetPicker`: `useLibrary` + `questionsOf`; saving calls `createSet({ name, items })`, and shows the 100-set message when it returns null. Its props do not change.
  - `useItemSource`: sets come from the library with `answeredOf` items; sets without answers are left out.
  - Team Obby `listSources`: one `loadLibrary()`. A set with 4 or more answered items appears under "ชุดคำถามของฉัน" as pairs; every set with a question also appears under "ครูเป็นคนถาม". Values stay `act:<id>` and `qset:<id>` so saved settings still match, resolved through `resolveSet`.
- [ ] **Step 5: Correct the public copy** in `app/game-maker/page.tsx`: typing happens on the ชุดคำถาม page, "50 ชุด" becomes "100 ชุด", and "หน้าชุดคำศัพท์" becomes "หน้าชุดคำถาม".
- [ ] **Step 6: Prove nothing uses the old stores.** Run `git grep -n "useQuestionSets\|useActivitySets\|loadQuestionSetStore\|loadActivitySetStore\|saveQuestionSetStore\|saveActivitySetStore" -- app components lib`. Expected: only definitions and tests inside `lib/questionSets` and `lib/activitySets`. Delete the four functions and the tests that cover only them; keep the sanitizers.
- [ ] **Step 7: Run in parallel** `npm run typecheck`, `npm run lint` and `npx vitest run`. Expected: all pass.
- [ ] **Step 8: Commit** Tasks 5–7 as `feat(question-sets): one place to write questions for every game`

---

### Task 8: Browser check and release

**Files:** none new; fixes go to the owning task's files.

Use `http://test.localhost:3000`, a separate origin, so the teacher's own data is untouched.

- [ ] **Step 1: Migration.** Before the first load, put real-shaped legacy data in both slots: a linked copy, a changed copy, a question-only set containing `5 - 3 = ?`, and a set with `wrong`. Open `/question-sets`. Expected: the right number of sets, no lost answers, both legacy strings byte-identical.
- [ ] **Step 2: Guest flow.** With empty storage: `/game-maker` → จับคู่ → type three pairs → เล่น. Then again with "ลองเล่นด้วยชุดตัวอย่าง". Expected: no sign-in prompt, and the sample leaves no set behind.
- [ ] **Step 3: Every reader.** From one mixed set open all seven games, public and `/app`. Open the set in Balloon Darts, Team Obby and both AR setups. Open `?fromSet=qset_…` for a merged set. Expected: right questions, no blank answers, never leaving `/app`.
- [ ] **Step 4: Two tabs.** Edit in tab A, then edit another set in tab B. Expected: both edits remain.
- [ ] **Step 5: Layout.** 375×812 and desktop: list, editor, notes, and a 300-character quiz prompt in play. Expected: nothing cut off, no horizontal scroll.
- [ ] **Step 6: Signed-in sync.** Check a guest with unsynced legacy sets who then signs in, and an account opened on an empty device. Needs a test account; do not use the teacher's. If none is available, say plainly that only the unit tests cover it.
- [ ] **Step 7: Run in parallel** `npm run typecheck`, `npm run lint`, `npx vitest run`; then `npm run build`. Expected: all pass. The running dev server shares `.next`: if the build refuses or would disturb it, build from a clean `git worktree`.
- [ ] **Step 8: Show the owner the result and ask before pushing `main`.**
