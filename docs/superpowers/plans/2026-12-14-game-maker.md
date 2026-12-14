# Game Maker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `/game-maker` page where a teacher types prompt–answer pairs once and plays them on the projector as matching, quiz, flash cards or anagram, switching game types without retyping.

**Architecture:** A new local-first library (`lib/activitySets`, synced through the existing `useCloudSync`) holds pair sets. One client app (`app/game-maker/GameMakerApp.tsx`) has three views driven by the query string: home (game cards + "my games"), editor, play. Each game type is a pure `*Model.ts` (vitest) plus a React component mounted inside a shared `GameShell` on the `/media` stage system. Existing Random Question and Mystery Board gain an opt-in `?fromSet=` loader.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind 4 + CSS modules, vitest (node env, tests co-located as `*.test.ts`).

**Spec:** [docs/superpowers/specs/2026-12-14-game-maker-design.md](../specs/2026-12-14-game-maker-design.md) — read it before any task.

## Global Constraints

- Works with no sign-in. Signed-in teachers sync via `useCloudSync("activitySets", store, { push: edited })`.
- localStorage key `khuncool.activitysets.v1`; cloud key `activitySets`; `APP_NAME.activitySets = "คลังเกมของฉัน"`.
- Caps: 50 sets, 200 items per set, 120 chars per side, set name ≤ 80 chars.
- Item shape `{ id, a, b }`; an item counts only when both `a` and `b` are non-empty after trim; duplicates (same a and b after whitespace collapse) are dropped on save.
- Never change the shape of `lib/questionSets` data. Write to it only through `useQuestionSets`.
- Games follow [docs/media-stage-contract.md](../../media-stage-contract.md): `useStage` + `.kc-stage` / `.kc-stage-body`, no `vw`/`vh`/`window.innerWidth`/`matchMedia` inside game code; size with `cqi`/`cqb` and stage tokens.
- Sound only via `KcSfx.play(name)` (`"click" | "correct" | "wrong" | "win" | "pop" | "whoosh" | ...`) and `speakEnglish` / `speakThai` from `lib/kcSfx.ts`; respect `KcSfx.isMuted()`.
- Track use with `useTrackToolUse("game-maker")`.
- Page name shown to teachers: **"สร้างเกมจากคำศัพท์ของครู"**. Game names: จับคู่ / ตอบคำถาม / บัตรคำพลิก / เรียงตัวอักษร.
- Minimum items: matching 3, quiz 2, flashcards 1, anagram 1. Matching ≤ 6 pairs per round; quiz ≤ 4 choices; anagram ≤ 14 graphemes.
- Design rules: spec §5.8. No new theme, no new graphics library; colours/fonts/radii from `app/globals.css` tokens; motion via transform/opacity, 200–300 ms step transitions, 400 ms shake/flip, honour `prefers-reduced-motion`; celebrations via `sideCannons`/`fireworks`/`clearFx` from `app/gift-exchange/fx.ts`. UI tasks (3–7, 9) invoke skills `frontend-design` and `design-taste-frontend` before writing UI, check against `ui-ux-pro-max` (run `python "C:/Users/ErosOwl/.claude/skills/ui-ux-pro-max/scripts/search.py" "<query>" --domain ux`), and finish with `impeccable` polish.
- Verify each task with `npm test`, `npm run typecheck`, `npm run lint`.

## Review Focus

1. **Thai text in anagram** — a word like `น้ำ` or `กล้วย` must never show a floating vowel/tone mark; tiles are grapheme clusters. Test in Task 7.
2. **Answers that repeat across items** (e.g. two words both meaning `ใหญ่`) — quiz must not show the same text twice nor mark a duplicate as wrong; matching must accept either equivalent card. Tests in Tasks 5 and 6.
3. **Pasting a messy Excel block** (header row, blank lines, trailing tabs, a line with no separator) — rows without both sides are reported, not silently merged. Test in Task 1.
4. **Opening Random Question / Mystery Board normally after this ships** — with no `fromSet` param the initial state is byte-for-byte what it was. Test in Task 8.
5. **A long answer on the projector** (e.g. a 120-char sentence) — card text shrinks via the fit helper but never below the readable floor; no overflow outside the card. Test in Task 3.

---

### Task 1: Activity set data layer

**Files:**
- Create: `lib/activitySets/types.ts`, `lib/activitySets/storage.ts`, `lib/activitySets/parsePaste.ts`
- Test: `lib/activitySets/storage.test.ts`, `lib/activitySets/parsePaste.test.ts`
- Modify: `lib/cloudSyncPolicy.ts:43-52` (add `activitySets: "khuncool.activitysets.v1"`), `lib/useCloudSync.ts` `APP_NAME` (add `activitySets: "คลังเกมของฉัน"`)

**Interfaces:**
- Produces:
  - `type TemplateId = "matching" | "quiz" | "flashcards" | "anagram"`
  - `type ActivityItem = { id: string; a: string; b: string }`
  - `type ActivitySet = { id; name; labelA; labelB; items: ActivityItem[]; createdAt: number; updatedAt: number; lastTemplate?: TemplateId; templateConfig: Partial<Record<TemplateId, Record<string, unknown>>>; questionSetId?: string }`
  - `type ActivitySetStore = { version: 1; sets: ActivitySet[] }`
  - constants `ACTIVITY_SETS_STORAGE_KEY`, `MAX_SETS = 50`, `MAX_ITEMS = 200`, `MAX_SIDE_LENGTH = 120`, `MAX_NAME_LENGTH = 80`, `DEFAULT_LABEL_A = "คำ / โจทย์"`, `DEFAULT_LABEL_B = "ความหมาย / คำตอบ"`, `EMPTY_ACTIVITY_SET_STORE`
  - `createActivitySetId(): string` (`aset_` prefix), `createItemId(): string`
  - `normalizeItems(items: readonly ActivityItem[]): ActivityItem[]` — trim, collapse whitespace, cut to 120, drop incomplete and duplicate rows, cap 200, keep ids
  - `sanitizeActivitySetStore(value: unknown): ActivitySetStore | null`
  - `loadActivitySetStore(): ActivitySetStore`, `saveActivitySetStore(store): void`
  - `parsePaste(text: string): { items: Array<{ a: string; b: string }>; skipped: number[] }` — `skipped` holds 1-based line numbers of non-blank lines that had no separator or an empty side

- [ ] **Step 1: Write failing tests**

`parsePaste.test.ts`:
- `"apple\tแอปเปิล\nbanana\tกล้วย"` → 2 items.
- separator precedence Tab → `|` → ` = ` → ` - `: `"2 x 3 = 6"` → `{a:"2 x 3", b:"6"}`; `"well-known - รู้จักดี"` → `{a:"well-known", b:"รู้จักดี"}` (only ` - ` with spaces splits); `"a|b|c"` → `{a:"a", b:"b|c"}` (split on first only).
- blank lines ignored; `"apple\t"` and `"nothing here"` appear in `skipped` with their line numbers; trailing `\r` removed.

`storage.test.ts`:
- `normalizeItems` drops `{a:"x", b:""}`, collapses `"  big   dog "` → `"big dog"`, drops second `{a:"cat", b:"แมว"}`, keeps `{a:"cat", b:"แมวน้อย"}`, cuts a 150-char side to 120, caps 250 items to 200.
- `sanitizeActivitySetStore` returns `null` for `null`, `{version:2}`, non-array `sets`; drops sets with no `id`; fills missing `templateConfig` with `{}` and missing labels with defaults; caps to 50 sets; drops an unknown `lastTemplate`.

- [ ] **Step 2: Run `npx vitest run lib/activitySets` — expect FAIL (modules missing)**

- [ ] **Step 3: Implement the four files and the two registry edits.** Model `storage.ts` on `lib/questionSets/storage.ts` (same SSR guard and try/catch on localStorage).

- [ ] **Step 4: Run `npx vitest run lib/activitySets && npm run typecheck` — expect PASS**

- [ ] **Step 5: Commit** `feat(game-maker): activity set data layer`

---

### Task 2: `useActivitySets` hook and sample sets

**Files:**
- Create: `lib/activitySets/useActivitySets.ts`, `lib/activitySets/samples.ts`, `lib/activitySets/reducers.ts`
- Test: `lib/activitySets/reducers.test.ts`

**Interfaces:**
- Consumes: Task 1 types and storage.
- Produces:
  - pure reducers in `reducers.ts`: `addSet(store, input: { name?: string; items?: ActivityItem[]; lastTemplate?: TemplateId }, now: number): { store; id }` (prepends; refuses at 50 by returning `{ store, id: null }`), `patchSet(store, id, patch: Partial<Pick<ActivitySet,"name"|"labelA"|"labelB"|"items"|"lastTemplate"|"questionSetId">>, now)`, `setTemplateConfig(store, id, template, config)`, `removeSet(store, id)`, `swapSides(store, id)`
  - `useActivitySets(): { store; hydrated; cloudStatus; createSet(input) => string | null; updateSet(id, patch); updateTemplateConfig(id, template, config); removeSet(id); swapSides(id) }` — same edit/hydrate/push pattern as `lib/questionSets/useQuestionSets.ts:15-43`
  - `SAMPLE_SETS: Array<{ key: string; name: string; labelA: string; labelB: string; items: Array<{a: string; b: string}> }>` — at least: `fruits-en` "ผลไม้ภาษาอังกฤษ" (10 pairs), `times-6` "สูตรคูณแม่ 6" (12 pairs `6 × n` → result), `animals-en` "สัตว์ภาษาอังกฤษ" (10 pairs)

- [ ] **Step 1: Write failing tests** for each reducer: `addSet` at 50 sets returns `id: null` and unchanged store; `patchSet` with `items` runs `normalizeItems` and bumps `updatedAt`; `swapSides` swaps every `a`/`b` and the two labels; `setTemplateConfig` merges without touching other templates; every `SAMPLE_SETS` entry passes `normalizeItems` unchanged and has ≥ 4 distinct answers (so quiz gets 4 choices).
- [ ] **Step 2: Run `npx vitest run lib/activitySets/reducers.test.ts` — expect FAIL**
- [ ] **Step 3: Implement reducers, samples and the hook** (hook only wraps reducers + persistence + `useCloudSync`).
- [ ] **Step 4: Run `npx vitest run lib/activitySets && npm run typecheck` — expect PASS**
- [ ] **Step 5: Commit** `feat(game-maker): activity set hook and sample sets`

---

### Task 3: App shell — home, editor, play routing, template registry, GameShell

**Files:**
- Create: `app/game-maker/GameMakerApp.tsx`, `app/game-maker/HomeView.tsx`, `app/game-maker/SetEditor.tsx`, `app/game-maker/PlayView.tsx`, `app/game-maker/GameShell.tsx`, `app/game-maker/GameMaker.module.css`, `app/game-maker/templates/registry.ts`, `app/game-maker/view.ts`, `app/game-maker/fitText.ts`
- Create (temporary until Task 9): `app/game-maker/page.tsx` rendering `<GameMakerApp />` with `robots: { index: false }`
- Test: `app/game-maker/view.test.ts`, `app/game-maker/fitText.test.ts`, `app/game-maker/templates/registry.test.ts`

**Interfaces:**
- Consumes: `useActivitySets`, `SAMPLE_SETS`, `TemplateId`.
- Produces:
  - `view.ts`: `type View = { kind: "home" } | { kind: "new"; template: TemplateId } | { kind: "edit"; setId: string } | { kind: "play"; setId: string; template: TemplateId }`; `parseView(params: URLSearchParams): View`; `viewToSearch(view: View): string`. Query shapes: `?new=<t>`, `?set=<id>`, `?set=<id>&play=<t>`. Unknown template → home.
  - `templates/registry.ts`: `type GameProps = { set: ActivitySet; config: Record<string, unknown>; onConfigChange(config: Record<string, unknown>): void; onFinish(): void }`; `type TemplateDef = { id: TemplateId; name: string; blurb: string; icon: string; minItems: number; Component: React.ComponentType<GameProps> }`; `TEMPLATES: TemplateDef[]` in order matching, quiz, flashcards, anagram; `missingItems(template: TemplateId, set: ActivitySet): number` (0 when playable). Components are lazy (`next/dynamic`) and start as a placeholder `<p>เร็ว ๆ นี้</p>` until Tasks 4–7 replace each.
  - `GameShell` props: `{ title: string; progress?: { done: number; total: number }; onRestart(): void; children: React.ReactNode }` — owns `useStage`, fullscreen button, mute toggle (`KcSfx.toggleMuted`), progress text `"3/10"`, restart button.
  - `fitText.ts`: `fitFontSize(text: string, opts: { max: number; min: number }): number` — returns a `cqi` value, linear step down by grapheme length, clamped to `[min, max]`.
  - `PlayView` renders the end screen when a game calls `onFinish`: buttons "เล่นอีกครั้ง", "เปลี่ยนเป็นเกมอื่น" (list of other playable templates), "แก้ชุดนี้"; and a "เปลี่ยนเกม" bar during play. Starting a template writes `lastTemplate`.

Behaviour (spec §5.1, §5.3, §5.4):
- Home: "เกมของฉัน" list (only if sets exist; each row: name, item count, `[เล่นต่อ]` → `lastTemplate` or editor if none playable, `[แก้]`, delete with `confirm()`); then four game cards as real `<a href="/game-maker?new=<id>">` links with icon, name, blurb.
- `?new=<t>`: editor for an unsaved draft; the set is created on the first non-empty item or on "ใช้ชุดตัวอย่าง" (sample picker), then URL replaced with `?set=<id>`.
- Editor: name field, two-column rows with labels, add/remove row, paste box using `parsePaste` showing "ข้าม N บรรทัด (บรรทัดที่ …)", swap-columns button, autosave on change, primary button `เล่น "<name>" ▸` for the chosen/last template, a "เกมอื่น" menu; disabled buttons show `ต้องมีอีก N ข้อ`.
- Navigation uses `history.pushState` via `router.push(viewToSearch(...))` so browser Back works.

- [ ] **Step 1: Write failing tests**
  - `view.test.ts`: round-trip every View kind; `?play=matching` without `set` → home; `?new=banana` → home.
  - `fitText.test.ts`: `"cat"` → `max`; a 120-char string → `min`; result never outside `[min,max]`; Thai `"กล้วย"` counted as 4 graphemes not 5 code points (use `Intl.Segmenter`).
  - `registry.test.ts`: `missingItems("matching", setWith(2))` → 1; `missingItems("quiz", setWith(2))` → 0; `missingItems("flashcards", setWith(0))` → 1; ids in `TEMPLATES` equal the `TemplateId` union in order.
- [ ] **Step 2: Run `npx vitest run app/game-maker` — expect FAIL**
- [ ] **Step 3: Implement** the files above.
- [ ] **Step 4: Run tests + typecheck + lint — expect PASS**
- [ ] **Step 5: Browser check** — `npm run dev` (or preview `/game-maker`): create a set from a game card, paste 3 rows from a tab-separated block, reload (still on `?set=`), Back returns home, set appears in "เกมของฉัน"; no console errors.
- [ ] **Step 6: Commit** `feat(game-maker): home, editor and play routing`

---

### Task 4: Flash cards

**Files:**
- Create: `app/game-maker/templates/flashcards/flashcardsModel.ts`, `.../FlashcardsGame.tsx`, `.../Flashcards.module.css`
- Test: `.../flashcardsModel.test.ts`
- Modify: `app/game-maker/templates/registry.ts` (replace placeholder)

**Interfaces:**
- Consumes: `GameProps`, `GameShell`, `fitFontSize`.
- Produces: `type FlashState = { order: string[]; index: number; flipped: boolean }`; `startFlash(itemIds: string[], rng: () => number): FlashState`; `flip(s)`, `next(s)`, `prev(s)` (clamped, reset `flipped`); `isLast(s)`; `detectLang(text: string): "en" | "th"` (Thai if any char in U+0E00–U+0E7F).
- Config: `{ front: "a" | "b" }` default `"a"`, persisted through `onConfigChange`.

Behaviour: big card shows front side; click / Space flips; ←/→ change card; speaker button calls `speakEnglish` or `speakThai` by `detectLang`; "สลับหน้าแรก" toggles `front`; "สุ่มลำดับ" restarts with new order; after the last card, Next calls `onFinish`.

- [ ] **Step 1: Failing tests** — `startFlash` with seeded rng is a permutation of ids; `next` at last index stays; `flip` then `next` → `flipped: false`; `detectLang("กล้วย")` → `"th"`, `detectLang("apple pie")` → `"en"`.
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement model + component** (keyboard listeners attached to the stage element, not `window`, to avoid hijacking the editor).
- [ ] **Step 4: Tests/typecheck/lint PASS; browser: play the fruits sample fullscreen, flip, arrows, speaker**
- [ ] **Step 5: Commit** `feat(game-maker): flash cards`

---

### Task 5: Quiz

**Files:** `app/game-maker/templates/quiz/{quizModel.ts, quizModel.test.ts, QuizGame.tsx, Quiz.module.css}`; modify registry.

**Interfaces:**
- Produces: `normalizeAnswer(text: string): string` (trim, collapse spaces, lowercase Latin); `buildQuestion(item: ActivityItem, all: ActivityItem[], rng): { itemId: string; prompt: string; choices: string[]; correctIndex: number }`; `type QuizState = { questions: ReturnType<typeof buildQuestion>[]; index: number; picked: number | null; correctCount: number }`; `startQuiz(items, rng)`, `pick(s, choiceIndex)` (no-op if already picked), `nextQuestion(s)`, `isDone(s)`.

`buildQuestion` rules: distractors are other items' `b` whose `normalizeAnswer` differs from the correct one and from each other; choices = min(4, 1 + available distinct distractors); correct position random.

Behaviour: prompt large; choices as 2×2 tiles (1 column in portrait); picking reveals correct (green) and picked-wrong (red), plays `correct`/`wrong`; "ต่อไป" advances; final screen shows `ตอบถูก X จาก Y ข้อ` then `onFinish`.

- [ ] **Step 1: Failing tests** — with 6 items, 4 choices, exactly one equals the item's `b`, no two choices normalize equal; items where two share `b = "ใหญ่"`: the question for one never offers the other's identical `ใหญ่` as a distractor; 2 items → 2 choices; `pick` twice keeps first pick and counts once.
- [ ] **Step 2: Run — FAIL** · **Step 3: Implement** · **Step 4: PASS + browser check with "สูตรคูณแม่ 6"**
- [ ] **Step 5: Commit** `feat(game-maker): quiz`

---

### Task 6: Matching

**Files:** `app/game-maker/templates/matching/{matchingModel.ts, matchingModel.test.ts, MatchingGame.tsx, Matching.module.css}`; modify registry.

**Interfaces:**
- Produces: `type Card = { key: string; itemId: string; side: "a" | "b"; text: string }`; `makeRounds(items, perRound: number, rng): ActivityItem[][]` (≤ perRound each, balanced so no round has fewer than 3 pairs unless total < 3); `type MatchState = { rounds; roundIndex; left: Card[]; right: Card[]; selected: string | null; matched: Set<string>; mistakes: number; startedAt: number }`; `startMatch(items, perRound, rng, now)`; `select(state, cardKey): { state; result: "selected" | "match" | "miss" | "ignored" }`; `isRoundDone`, `nextRound`, `isDone`.
- Config: `{ perRound: number }` default 6, allowed 3–6.

Match rule: two cards match when they come from different sides and either share `itemId` **or** their texts on the opposite side normalize equal (so duplicate meanings are accepted). Use `normalizeAnswer` from Task 5's model.

Behaviour: left column `a` cards, right column `b` cards, each shuffled; click one then another; match → lock + `correct`; miss → shake 400 ms + `wrong` + `mistakes++`; round done → next round; end screen shows time and mistakes, then `onFinish`.

- [ ] **Step 1: Failing tests** — 13 items, perRound 6 → every round has 3–6 pairs and sizes sum to 13; 2 items → one round of 2; selecting same-side card twice switches selection (`"selected"`); correct pair → `"match"`; duplicate meanings `{cat, แมว}` `{kitty, แมว}`: selecting `cat` then the `แมว` card from `kitty` → `"match"`; clicking a matched card → `"ignored"`.
- [ ] **Step 2: FAIL** · **Step 3: Implement** · **Step 4: PASS + browser check, 13-item set, fullscreen on projector-size stage**
- [ ] **Step 5: Commit** `feat(game-maker): matching`

---

### Task 7: Anagram

**Files:** `app/game-maker/templates/anagram/{anagramModel.ts, anagramModel.test.ts, AnagramGame.tsx, Anagram.module.css}`; modify registry; editor note in `SetEditor.tsx`.

**Interfaces:**
- Produces: `graphemes(text: string): string[]` (`Intl.Segmenter(undefined, { granularity: "grapheme" })`); `MAX_GRAPHEMES = 14`; `isPlayableWord(text): boolean` (1 < non-space graphemes ≤ 14); `scramble(text, rng): { tiles: { key: string; g: string }[]; slots: number[] }` — spaces are fixed slots, never tiles; reshuffle until order differs from original when that is possible (all-identical letters such as `"aa"` return as is); `type AnagramState = { words: string[]; index; placed: (string | null)[]; tiles; hintShown: boolean; revealed: boolean }`; `startAnagram(items, side: "a" | "b", rng)`, `placeTile`, `removeTile`, `checkWord(state): boolean | null` (null until full), `showHint`, `reveal`, `nextWord`, `isDone`.
- Config: `{ side: "a" | "b" }` default `"a"`. Hint shows the other side.

Behaviour: tiles below, slots above; click tile → fills next empty slot; click filled slot → returns tile; when full, correct → `correct` + auto-advance after 900 ms; wrong → `wrong` + shake; buttons คำใบ้ / เฉลย / ข้าม. Editor shows `ข้อที่ยาวเกิน 14 ตัวจะถูกข้ามในเกมเรียงตัวอักษร (N ข้อ)` when any exist on the chosen side.

- [ ] **Step 1: Failing tests** — `graphemes("น้ำ").join("") === "น้ำ"` and no element is a lone combining mark (`/^\p{M}/u` false for all); `graphemes("กล้วย")` → `["ก","ล้","ว","ย"]`; `scramble("ice cream")` keeps the space at index 3; scrambled tiles join (sorted) equal original graphemes (sorted); `scramble("cat")` order ≠ `["c","a","t"]` over 50 seeded runs; `isPlayableWord("a")` false, 15-letter word false.
- [ ] **Step 2: FAIL** · **Step 3: Implement** · **Step 4: PASS + browser check with Thai side `b` of fruits sample**
- [ ] **Step 5: Commit** `feat(game-maker): anagram`

---

### Task 8: Hand-off to Random Question and Mystery Board

**Files:**
- Create: `app/game-maker/handoff.ts`, `app/game-maker/handoff.test.ts`, `lib/questionSets/fromSet.ts`, `lib/questionSets/fromSet.test.ts`
- Modify: `app/game-maker/PlayView.tsx` / `HomeView.tsx` (two extra buttons "สุ่มคำถาม", "Mystery Board" in the switch bar and end screen), `app/random-question/page.tsx` + `QuestionApp.tsx`, `app/mystery-board/MysteryBoardApp.tsx` (+ its page)

**Interfaces:**
- Produces:
  - `planHandoff(set: ActivitySet, questionSetIds: string[], questionSetCount: number): { action: "update"; id: string } | { action: "create" } | { action: "full" }` — update when `set.questionSetId` is in `questionSetIds`; create when absent/stale and count < 50; `full` otherwise.
  - `readFromSetParam(search: string): string | null` (valid only for `qset_` ids) and `questionsForSet(id: string): string[] | null` (reads via `loadQuestionSetStore`).
- Flow: button → `planHandoff` → `useQuestionSets().updateSet(id, { name, questions: items.map(i => i.a) })` or `createSet(name, ...)` then `updateSet(activityId, { questionSetId })` → `router.push("/random-question?fromSet=<id>")` or `/mystery-board?fromSet=<id>`. `full` → inline message `คลังคำถามเต็ม 50 ชุดแล้ว ลบชุดเก่าในหน้าชุดคำถามก่อน`.
- Random Question: on mount, if `readFromSetParam(location.search)` resolves, `setQuestions(those)`; otherwise unchanged.
- Mystery Board: in the restore effect (`MysteryBoardApp.tsx:82-92`), when the param resolves and no `initialSettings`, use `{ ...loadSettings(), mode: "question", questions }` **and skip `saveSettings` for this session until the teacher edits a setting** (add an `ephemeral` ref cleared in `patchSettings`).

- [ ] **Step 1: Failing tests** — `planHandoff` three branches incl. stale id; `readFromSetParam("?fromSet=qset_abc")` → `"qset_abc"`, `"?fromSet=../x"` → null, `""` → null; `questionsForSet` unknown id → null.
- [ ] **Step 2: FAIL** · **Step 3: Implement**
- [ ] **Step 4: PASS**; browser: (a) open `/random-question` and `/mystery-board` without params — same starting content as `main` (compare against `git stash`ed run or screenshot before change); (b) hand-off from a set — tool shows that set's `a` values; Mystery Board's saved questions unchanged after reload without param; (c) create a question set by hand named like the activity set — not overwritten.
- [ ] **Step 5: Commit** `feat(game-maker): send a set to random question and mystery board`

---

### Task 9: SEO page, guide, links

**Files:**
- Modify: `app/game-maker/page.tsx` (full page like `app/gift-exchange/page.tsx`: metadata, canonical `https://www.khuncool.com/game-maker`, JSON-LD Breadcrumb + WebApplication + HowTo + FAQPage, `ToolGuide` sections, related links), `app/tools/data.ts` (new `TOOLS` entry, icon 🎮, `href: "/game-maker"`, cover image placeholder reused until a cover is made), `app/blog/wordwall-free-alternative/page.tsx` (link + one paragraph), `app/question-sets/page.tsx` or its app (one-line link "อยากเล่นเป็นเกมจับคู่/ตอบคำถาม → สร้างเกมจากคำศัพท์ของครู")
- Remove `robots: { index: false }` added in Task 3.

Copy decisions (exact):
- Title: `สร้างเกมจากคำศัพท์ของครู จับคู่ ตอบคำถาม บัตรคำ เรียงอักษร ฟรี | khuncool`
- Description: `พิมพ์คำศัพท์หรือโจทย์ของคุณครั้งเดียว แล้วเล่นเป็นเกมจับคู่ ตอบคำถาม บัตรคำพลิก หรือเรียงตัวอักษรบนจอหน้าห้องได้ทันที ใช้ฟรี ไม่ต้องสมัคร วางจาก Excel ได้`
- keywords include: `สร้างเกมออนไลน์`, `เกมจับคู่คำศัพท์`, `บัตรคำออนไลน์`, `เกมตอบคำถาม`, `สุ่มคำศัพท์`, `wordwall ฟรี`, `สื่อการสอนภาษาอังกฤษ`
- FAQ (≥ 5): ต้องสมัครไหม / วางจาก Excel ยังไง / ใช้กับภาษาไทยได้ไหม / ต้องมีกี่ข้อ / ต่างจาก Wordwall อย่างไร

- [ ] **Step 1:** `npx vitest run` for any existing sitemap/tools tests — PASS before change.
- [ ] **Step 2:** Implement page + links.
- [ ] **Step 3:** `npm test && npm run typecheck && npm run lint && npm run build` — all PASS; `/game-maker` in the built sitemap.
- [ ] **Step 4:** Browser: page renders guide + FAQ under the app; Lighthouse-free sanity: one `<h1>`, canonical present, no console errors; mobile 375 px and desktop 1440 px screenshots.
- [ ] **Step 5: Commit** `feat(game-maker): public page, guide and links`
