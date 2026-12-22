# AR Lean Quiz ("เอียงตอบ") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A projector game at `/media/ar/lean-quiz` where one student at a time answers A (left) or B (right) by standing on that side of the camera, inside a new `/media/ar` hub built to host more AR games.

**Architecture:** Pure, tested modules decide everything (which side a body is on, how questions are built, how a match advances); thin React components wire them to the camera. Camera + MediaPipe pose detection live in a shared `app/media/ar/_camera/` folder that any future AR game reuses. Questions come from the existing activity sets (`lib/activitySets`), extended with an optional `wrong` distractor field.

**Tech Stack:** Next.js 16 app router, React 19, TypeScript, Tailwind 4 + CSS modules, vitest (node env), `@mediapipe/tasks-vision` (Pose Landmarker lite, self-hosted).

**Spec:** `docs/superpowers/specs/2026-12-22-ar-lean-quiz-design.md`

## Global Constraints

- Camera frames are processed on the device only; never sent, never stored. On-screen copy: "ภาพจากกล้องประมวลผลในเครื่องนี้เท่านั้น ไม่ถูกส่งหรือบันทึก"
- MediaPipe wasm and model are served from this site's `public/mediapipe/`; no runtime CDN fetch.
- Pose Landmarker **lite**, camera 640×480, detection throttled to ~15 fps (every 66 ms).
- Exactly 2 choices per question; correct side randomised per question.
- Modes: `teams` (2–6 teams, default 2, +1 per correct answer) and `free` (no score).
- Question count 5 / 10 / 15 / all (default 10). Countdown 3 / 5 / 8 s (default 5). Grace 2 s, once per question.
- Centre band = 10% of width (0.45–0.55 of mirrored screen x); hysteresis 0.03.
- Keyboard: Space = start / next; ← / → = choose side (overrides camera until reveal).
- Game must remain fully playable without a camera.
- Old activity sets without `wrong` keep working everywhere; game-maker must not drop `wrong` on save.
- Thai UI copy; stage uses `.kc-stage` + `useStage` (container-query units).

## Review Focus

1. **Student steps out of frame mid-countdown** → side becomes `none`; at lock this triggers grace, not a wrong answer. (Task 4 test `lock with none enters grace`.)
2. **Two people in frame** (a friend walks past) → the largest body wins, side must not flip to the friend. (Task 5 test `pickMainPose picks largest torso`.)
3. **Camera permission denied / no camera / http** → setup still starts the game in keyboard-and-tap mode with a visible notice. (Task 5 status mapping test + Task 9 browser check.)
4. **Set whose answers are all identical or has 1 item and no `wrong`** → cannot build a question; teacher sees why and the start button is disabled. (Task 3 test `canPlay false when no distractor possible`.)
5. **Body hovering on the centre line** → no flicker between sides thanks to hysteresis. (Task 2 test `stays left inside hysteresis margin`.)

---

### Task 1: Optional `wrong` distractor on activity items

**Files:**
- Modify: `lib/activitySets/types.ts`, `lib/activitySets/storage.ts` (`normalizeItems`, `sanitizeItem`), `lib/activitySets/parsePaste.ts`
- Check (no change expected): `app/game-maker/SetEditor.tsx`, `lib/activitySets/reducers.ts` — any place that rebuilds items as `{ id, a, b }` must spread the original item so `wrong` survives.
- Test: `lib/activitySets/storage.test.ts`, `lib/activitySets/parsePaste.test.ts`

**Interfaces:**
- Produces: `ActivityItem = { id: string; a: string; b: string; wrong?: string }`; `parsePaste(text)` → `{ items: Array<{ a: string; b: string; wrong?: string }>; skipped: number[] }`

- [ ] **Step 1: Write failing tests**

```ts
// storage.test.ts
it("normalizeItems keeps a cleaned wrong and drops an empty one", () => {
  const out = normalizeItems([{ id: "1", a: "6×7", b: "42", wrong: "  48 " }, { id: "2", a: "x", b: "y", wrong: "  " }]);
  expect(out[0].wrong).toBe("48");
  expect("wrong" in out[1]).toBe(false);
});
it("sanitizeActivitySetStore keeps wrong from stored JSON", () => { /* store with one item having wrong:"48" → item.wrong === "48" */ });
it("normalizeItems drops wrong equal to b", () => { /* a:"x", b:"y", wrong:"y" → no wrong */ });
// parsePaste.test.ts
it("reads a third column as wrong", () => {
  expect(parsePaste("6×7 | 42 | 48").items).toEqual([{ a: "6×7", b: "42", wrong: "48" }]);
  expect(parsePaste("cat\tแมว\tหมา").items[0].wrong).toBe("หมา");
});
it("two columns still give no wrong", () => { expect(parsePaste("a = b").items).toEqual([{ a: "a", b: "b" }]); });
```

- [ ] **Step 2:** `npx vitest run lib/activitySets` → new tests FAIL.
- [ ] **Step 3:** Implement. `wrong` is cleaned with the same `cleanSide` (trim, collapse spaces, MAX_SIDE_LENGTH); omitted when empty or equal to `b` after cleaning. Dedup key stays `a\0b`. `parsePaste`: after splitting `a` off at the first separator, if the remainder contains the same separator, split it once more into `b` and `wrong`.
- [ ] **Step 4:** `npx vitest run lib/activitySets` and `npx vitest run app/game-maker` → PASS. Grep for `{ id: ` item rebuilds in `SetEditor.tsx`/`reducers.ts` and fix any that would drop `wrong`.
- [ ] **Step 5:** Commit `feat(activity-sets): optional wrong distractor per item`.

---

### Task 2: Which side is the body on

**Files:**
- Create: `app/media/ar/lean-quiz/side.ts`
- Test: `app/media/ar/lean-quiz/side.test.ts`

**Interfaces:**
- Consumes: `Landmark` from Task 5 (`app/media/ar/_camera/pose.ts`). If Task 5 is not done yet, define `Landmark` there first (it is a type only).
- Produces:
  - `type Side = "left" | "right" | "center" | "none"`
  - `bodyScreenX(landmarks: Landmark[] | null): number | null` — mean `x` of shoulders (11, 12) and hips (23, 24) with `visibility >= 0.5`, mirrored (`1 - x`); `null` if fewer than 2 such points or no landmarks.
  - `classifySide(screenX: number | null, previous: Side): Side`

- [ ] **Step 1: Write failing tests**

```ts
const lm = (x: number) => Array.from({ length: 33 }, () => ({ x, y: 0.5, visibility: 0.9 }));
it("mirrors image x", () => expect(bodyScreenX(lm(0.2))).toBeCloseTo(0.8));
it("null when torso not visible", () => expect(bodyScreenX(lm(0.2).map(p => ({ ...p, visibility: 0.1 })))).toBeNull());
it("null x is none", () => expect(classifySide(null, "left")).toBe("none"));
it("left of band", () => expect(classifySide(0.30, "center")).toBe("left"));
it("right of band", () => expect(classifySide(0.70, "center")).toBe("right"));
it("inside band from center", () => expect(classifySide(0.50, "center")).toBe("center"));
it("stays left inside hysteresis margin", () => expect(classifySide(0.47, "left")).toBe("left"));
it("leaves left past margin", () => expect(classifySide(0.49, "left")).toBe("center"));
it("stays right inside margin", () => expect(classifySide(0.53, "right")).toBe("right"));
```

- [ ] **Step 2:** `npx vitest run app/media/ar/lean-quiz/side.test.ts` → FAIL.
- [ ] **Step 3:** Implement. Constants `CENTER_LOW = 0.45`, `CENTER_HIGH = 0.55`, `HYSTERESIS = 0.03`. When `previous` is `left`, the left boundary becomes `0.45 + 0.03`; when `right`, the right boundary becomes `0.55 - 0.03`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(ar-lean-quiz): side classifier with centre band and hysteresis`.

---

### Task 3: Two-choice questions from an activity set

**Files:**
- Create: `app/media/ar/lean-quiz/questions.ts`
- Test: `app/media/ar/lean-quiz/questions.test.ts`

**Interfaces:**
- Consumes: `ActivityItem` (Task 1), `normalizeAnswer` exported from `app/game-maker/templates/quiz/quizModel.ts`.
- Produces:
  - `type LeanQuestion = { id: string; prompt: string; left: string; right: string; correct: "left" | "right" }`
  - `type QuestionCount = 5 | 10 | 15 | "all"`
  - `distractorFor(item: ActivityItem, all: ActivityItem[], rng: () => number): string | null` — `item.wrong` if set, else a random other item's `b` whose normalized form differs from `item.b`'s.
  - `buildLeanQuestions(items: ActivityItem[], count: QuestionCount, rng: () => number): LeanQuestion[]` — shuffled, items without a distractor skipped, capped at `count`.
  - `canPlay(items: ActivityItem[]): boolean` — at least one buildable question.

- [ ] **Step 1: Write failing tests** (use a seeded rng, e.g. a small LCG helper in the test)

```ts
it("uses wrong when present", () => expect(distractorFor({ id: "1", a: "q", b: "42", wrong: "48" }, [], rng)).toBe("48"));
it("falls back to another item's b, never one equal to the answer", () => { /* items b: "42","42 ","48" → distractor for first is "48" */ });
it("returns null when no distractor possible", () => expect(distractorFor({ id: "1", a: "q", b: "x" }, [{ id: "1", a: "q", b: "x" }], rng)).toBeNull());
it("canPlay false when no distractor possible", () => expect(canPlay([{ id: "1", a: "q", b: "x" }])).toBe(false));
it("caps at count and 'all' returns every buildable", () => { /* 12 items → count 5 → length 5; "all" → 12 */ });
it("places correct on both sides across many questions", () => { /* 40 items → some correct==="left" and some "right"; left/right of each holds b and distractor */ });
```

- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(ar-lean-quiz): two-choice questions from activity sets`.

---

### Task 4: Match state

**Files:**
- Create: `app/media/ar/lean-quiz/match.ts`
- Test: `app/media/ar/lean-quiz/match.test.ts`

**Interfaces:**
- Consumes: `LeanQuestion` (Task 3), `Side` (Task 2).
- Produces:
  - `type Mode = "teams" | "free"`
  - `type Team = { name: string; color: string; score: number }`
  - `type Phase = "ready" | "countdown" | "grace" | "reveal" | "done"`
  - `type MatchState = { mode: Mode; questions: LeanQuestion[]; index: number; phase: Phase; teams: Team[]; turn: number; answer: "left" | "right" | null; correctCount: number; graceUsed: boolean }`
  - `DEFAULT_TEAMS: Array<{ name: string; color: string }>` — 6 entries: ทีมแดง `#E5484D`, ทีมน้ำเงิน `#3E63DD`, ทีมเขียว `#30A46C`, ทีมเหลือง `#F5B400`, ทีมม่วง `#8E4EC6`, ทีมส้ม `#F76B15`
  - `startMatch(mode: Mode, questions: LeanQuestion[], teams: Array<{ name: string; color: string }>): MatchState` (teams ignored in `free`)
  - `beginCountdown(s): MatchState` — `ready → countdown`, else unchanged
  - `lockAnswer(s, side: Side): MatchState` — from `countdown`: left/right → `reveal`; center/none → `grace` (sets `graceUsed`). From `grace`: left/right → `reveal`; else `reveal` with `answer: null`. On reveal: correct → `correctCount+1`, and in teams mode `teams[turn].score+1`.
  - `nextQuestion(s): MatchState` — `reveal →` next index `ready`, `turn = (turn+1) % teams.length`, reset `answer`/`graceUsed`; after last → `done`.
  - `ranking(s): Team[]` — sorted by score desc, stable.

- [ ] **Step 1: Write failing tests**: `countdown → reveal on right`; `correct answer scores current team in teams mode`; `free mode counts correct but has no teams`; `lock with none enters grace`; `grace then none reveals with null and no score`; `grace only once`; `turn rotates across teams`; `last question goes to done`; `beginCountdown ignored outside ready`; `ranking sorts by score`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(ar-lean-quiz): match state with teams, free mode and grace`.

---

### Task 5: Shared AR camera and pose detection

**Files:**
- Modify: `package.json` (add `@mediapipe/tasks-vision`)
- Create: `public/mediapipe/wasm/*` (copied from `node_modules/@mediapipe/tasks-vision/wasm`), `public/mediapipe/pose_landmarker_lite.task` (model, ~6 MB, from Google's MediaPipe model storage — **needs the teacher's OK to download**)
- Create: `scripts/copy-mediapipe.mjs` (copies the wasm folder; run after install, document in the file header)
- Create: `app/media/ar/_camera/pose.ts`, `app/media/ar/_camera/useCamera.ts`, `app/media/ar/_camera/usePose.ts`, `app/media/ar/_camera/CameraCheck.tsx`, `app/media/ar/_camera/camera.module.css`
- Test: `app/media/ar/_camera/pose.test.ts`

**Interfaces:**
- Produces:
  - `type Landmark = { x: number; y: number; visibility?: number }` (pose.ts)
  - `pickMainPose(poses: Landmark[][]): Landmark[] | null` — largest torso box (shoulders+hips); `null` for empty input.
  - `type CameraStatus = "idle" | "requesting" | "ready" | "denied" | "unavailable" | "insecure"`
  - `cameraErrorStatus(err: unknown): CameraStatus` — `NotAllowedError`/`SecurityError` → `denied`; `NotFoundError`/`OverconstrainedError` → `unavailable`; anything else → `unavailable`.
  - `useCamera(): { videoRef: RefObject<HTMLVideoElement | null>; status: CameraStatus; start(): Promise<void>; stop(): void }` — `insecure` when `!window.isSecureContext`; `facingMode: "user"`, 640×480; stops all tracks on unmount.
  - `usePose(video: HTMLVideoElement | null, enabled: boolean): { landmarks: Landmark[] | null; ready: boolean; error: string | null }` — `PoseLandmarker.createFromOptions` with `/mediapipe/wasm` and `/mediapipe/pose_landmarker_lite.task`, `runningMode: "VIDEO"`, `numPoses: 2`, try `delegate: "GPU"` then `"CPU"`; rAF loop calling `detectForVideo` no more than every 66 ms; result through `pickMainPose`.
  - `<CameraCheck landmarks status onReady onSkip />` — mirrored video, silhouette guide, live hint ("ไม่เห็นใครเลย" / "ถอยหลังอีกนิด" when torso box height > 0.8 / "พร้อมแล้ว!"), privacy line, "เล่นโดยไม่ใช้กล้อง" button calling `onSkip`.

- [ ] **Step 1: Write failing tests** for `pickMainPose` (`picks largest torso`, `null on empty`) and `cameraErrorStatus` (each mapping above).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `pose.ts` (pure) → Run → PASS.
- [ ] **Step 4:** `npm install @mediapipe/tasks-vision`, add and run `scripts/copy-mediapipe.mjs`, place the model file (after OK). Implement hooks and `CameraCheck`.
- [ ] **Step 5:** `npm run typecheck` and `npm run lint` → clean.
- [ ] **Step 6:** Commit `feat(ar): shared camera, self-hosted pose landmarker and camera check`.

---

### Task 6: Setup screen and in-game question entry

**Files:**
- Create: `app/media/ar/lean-quiz/SetupPanel.tsx`, `app/media/ar/lean-quiz/LeanQuiz.module.css`
- Test: covered by Tasks 1, 3 (pure logic); UI checked in Task 9.

**Interfaces:**
- Consumes: `useActivitySets()` (`store.sets`, `createSet({ name, items })`), `SAMPLE_SETS`, `parsePaste` (Task 1), `canPlay`/`buildLeanQuestions`/`QuestionCount` (Task 3), `Mode`/`DEFAULT_TEAMS` (Task 4).
- Produces: `<SetupPanel onStart={(cfg: LeanConfig) => void} />` with `type LeanConfig = { questions: LeanQuestion[]; mode: Mode; teams: Array<{ name: string; color: string }>; countdown: 3 | 5 | 8 }` (export the type from `match.ts`).

- [ ] **Step 1:** Source picker with two tabs: "ชุดกิจกรรมของฉัน" (teacher's sets, then sample sets) and "พิมพ์คำถามเอง" (textarea, placeholder `6 × 7 | 42 | 48`, shows skipped line numbers, button "บันทึกเป็นชุดกิจกรรม" → `createSet`). Link to `/sets` for full editing.
- [ ] **Step 2:** Mode toggle (แข่งทีม / เล่นสนุก), team count 2–6 with editable names, question count, countdown. Start disabled with reason when `!canPlay`.
- [ ] **Step 3:** `npm run typecheck` → clean. Commit `feat(ar-lean-quiz): setup with activity sets or typed questions`.

---

### Task 7: Game screen

**Files:**
- Create: `app/media/ar/lean-quiz/LeanQuizApp.tsx` (screen switch: setup → camera check → play → summary), `app/media/ar/lean-quiz/PlayStage.tsx`, `app/media/ar/lean-quiz/Summary.tsx`
- Modify: `app/media/ar/lean-quiz/LeanQuiz.module.css`

**Interfaces:**
- Consumes: everything above; `useStage` from `app/media/_stage/useStage.ts` + `stage.css`; `KcSfx.play("tick" | "correct" | "wrong" | "win")`; `sideCannons`/`clearFx` from `app/gift-exchange/fx.ts`; `fitFontSize` from `app/game-maker/fitText.ts`.

- [ ] **Step 1:** `PlayStage`: mirrored faded video background; top bar (team turn chip in teams mode, `ข้อ n/N`, scores); prompt; two halves A/B, live highlight of `classifySide(bodyScreenX(landmarks), prev)` unless a manual ←/→ choice is set for this question; centred countdown digit with `tick` each second.
- [ ] **Step 2:** Timers: countdown → `lockAnswer(state, manual ?? liveSide)`; in `grace` show "เลือกฝั่งก่อนนะ!" for 2 s then lock again. Reveal: correct half green glow + `correct` + `sideCannons`; wrong half red shake + `wrong`. Space = `beginCountdown` in `ready`, `nextQuestion` in `reveal`. Tap on a half = manual choice. Without camera, live side is always `none` so manual choice decides.
- [ ] **Step 3:** `Summary`: teams → podium from `ranking`; free → "ตอบถูก X จาก Y ข้อ"; `win` sound once; buttons "เล่นอีกครั้ง" (same source, rebuilt questions) and "เปลี่ยนชุดคำถาม".
- [ ] **Step 4:** Respect `reducedMotion()` for shake/confetti. `npm run typecheck` and `npm run lint` → clean.
- [ ] **Step 5:** Commit `feat(ar-lean-quiz): projector game screen with countdown, reveal and summary`.

---

### Task 8: AR hub, game page and site links

**Files:**
- Create: `app/media/ar/data.ts` (`AR_MEDIA` list, same item shape as `app/media/social-studies/data.ts` `MEDIA` minus `topic`), `app/media/ar/page.tsx` (hub: breadcrumb, intro, grid of `AR_MEDIA`, one "เร็ว ๆ นี้" placeholder card, privacy note), `app/media/ar/lean-quiz/page.tsx` (metadata, JSON-LD, breadcrumb หน้าแรก › สื่อการสอน › เกม AR › เอียงตอบ, `<LeanQuizApp />`, "วิธีเล่นในห้องเรียน" list, related links — same layout as `app/media/social-studies/coordinate-explorer/page.tsx`)
- Create: `scripts/make-lean-quiz-cover.mjs` → `public/assets/game-covers/lean-quiz.webp` (follow `scripts/make-coordinate-explorer-cover.mjs`)
- Modify: `app/media/page.tsx` (an "เกม AR ใช้กล้องจับท่า" banner card linking `/media/ar`, placed after the subjects grid; not added to `SUBJECTS`), `components/Header.tsx` (`MEDIA_SUBMENU` group `{ subject: "เกม AR", subjectHref: "/media/ar", games: AR_MEDIA… }`), `app/sitemap.ts` if pages are listed by hand.

- [ ] **Step 1:** Build the pages and links. **Step 2:** `npm run build` → succeeds, both routes listed.
- [ ] **Step 3:** `npm test` → all pass.
- [ ] **Step 4:** Commit `feat(ar): AR games hub, lean-quiz page, cover and navigation`.

---

### Task 9: Verify in the browser

- [ ] **Step 1:** Add/confirm a `.claude/launch.json` entry for `npm run dev` (port 3000); `preview_start`.
- [ ] **Step 2:** `/media/ar` and `/media/ar/lean-quiz` render; header menu shows "เกม AR"; no console errors.
- [ ] **Step 3:** Without a camera in the preview: denied/unavailable notice appears, "เล่นโดยไม่ใช้กล้อง" works; full 5-question match in teams mode via Space and ←/→; scores and turn rotate; summary podium shows. Repeat in free mode.
- [ ] **Step 4:** Typed questions with and without a third column play correctly; "บันทึกเป็นชุดกิจกรรม" makes the set appear in `/sets` and it still opens in game-maker with `wrong` intact.
- [ ] **Step 5:** Network panel: `/mediapipe/...` requested from localhost only.
- [ ] **Step 6:** Screenshot the play stage for the teacher. Real-camera side detection is checked by the teacher on a device (the preview pane has no camera).
