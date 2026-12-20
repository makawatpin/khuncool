# นักสำรวจตามพิกัด (Coordinate Explorer) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A projector-first, touch-first team geography game for ป.6 at `/media/social-studies/coordinate-explorer`: each round a globe spins and unrolls into a flat ASEAN map, teams take turns placing hidden pins, then a reveal scores them by gold/silver/bronze rings.

**Architecture:** Pure, tested logic (`geo.ts`, `scoring.ts`, `deck.ts`, `match.ts`, `viewport.ts`) drives a client app (`CoordinateExplorerApp.tsx`) that renders an SVG map (`MapView.tsx`) inside the shared `.kc-stage`, with a lazily imported three.js intro (`globe/`). Map data is pre-built once from Natural Earth by `scripts/build-geo.mjs` into `public/geo/` and committed.

**Tech Stack:** Next.js app router, React, TypeScript, CSS modules with container query units, three.js (already a dependency), vitest, sharp + playwright (already installed, scripts only).

**Spec:** `docs/superpowers/specs/2026-12-20-coordinate-explorer-design.md` — read it before any task; section numbers below refer to it.

## Global Constraints

- No new runtime dependencies. Geo math is hand-written (spec §6).
- Game code never reads the viewport: no `vw`/`vh`/`dvh`/`innerWidth`/`matchMedia`; sizes in `cqi`/`cqb`/`%`/stage tokens; all sizing in `.module.css`, never inline (docs/media-stage-contract.md §1–3).
- Two-layer stage: `<div {...stageProps} className="kc-stage"><div className="kc-stage-body ...">` via `useStage` from `app/media/_stage/useStage.ts`.
- Game controls use `kc-tap`; toolbar/menu buttons use `kc-tap-chrome`; primary button ≥ 56px tall on the wide shape; ≥ 8px between buttons (spec §7.1).
- Mission text ≥ ~4.5cqh; colour contrast ≥ 4.5:1; team pins carry a letter, not colour alone (spec §7).
- Every keyboard shortcut has an on-screen equivalent; nothing is hover-only (spec §7.1).
- Use existing tokens in `app/globals.css`; reuse `sfx` from `app/team-obby/sound.ts` and `sideCannons`/`fireworks`/`clearFx`/`reducedMotion` from `app/gift-exchange/fx.ts`.
- Region bounds: lat 12°S–30°N, lon 88°E–142°E. Projection: equirectangular.
- Ring defaults: ASEAN view gold ≤100 km, silver ≤300, bronze ≤600; Thailand view ≤30 / ≤80 / ≤150. Points 100 / 70 / 40 / 10. No closest bonus. Disaster cards not ×2.
- Satellite card: one per team per game; usable only when the team is last or more than 150 behind the leader; +30 on gold that round.
- Defaults: 4 teams (2–6), 10 rounds (5/10/15), timer off (30 s when on).
- Bank: 60 missions = coords 10, line 5, direction 9, place 12, terrain 16, disaster 8. Knowledge ≤ 120 characters. Every mission has a `source`.
- Geo assets: GeoJSON total ≤ ~300 KB, relief webp ≤ ~250 KB.
- Downloading Natural Earth data needs the user's explicit OK in chat first (state file, source, size).
- Commit on `main` (user's standing rule); do not push unless asked. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A pin in the sea next to Indonesia on the equator mission → 10 points, medal "none", no crash (Task 2 test `line target off land`).
2. Teacher ticks categories that hold fewer missions than the chosen round count → game runs with what exists and setup says so (Task 3 test `returns fewer when bank is short`; Task 8 shows "มี N ข้อในหมวดที่เลือก").
3. Second finger lands while the first is dragging a pin → gesture becomes pinch/pan and the pin goes back where it was before the touch (Task 6 test `second pointer cancels drag`).
4. All teams tied (start of game) → nobody may use the satellite card (Task 4 test `satellite not usable when all tied`).
5. Device rotated or stage resized mid-round → pins stay on the same place, since they are stored as lon/lat (Task 6 test `pin survives resize`).

---

### Task 1: Geo math

**Files:**
- Create: `app/media/social-studies/coordinate-explorer/geo.ts`
- Test: `app/media/social-studies/coordinate-explorer/geo.test.ts`

**Interfaces:**
- Produces:
  - `type LonLat = [lon: number, lat: number]`
  - `type Bounds = { west: number; east: number; south: number; north: number }`
  - `const VIEWS: Record<"asean" | "thailand", Bounds>` = asean `{west:88,east:142,south:-12,north:30}`, thailand `{west:96,east:107,south:5,north:21}`
  - `haversineKm(a: LonLat, b: LonLat): number` (R = 6371.0088)
  - `pointInPolygons(p: LonLat, polys: LonLat[][]): boolean` (even-odd ray casting, each polygon = one ring)
  - `distToPolygonsKm(p: LonLat, polys: LonLat[][]): number` (0 when inside; else min distance to any edge)
  - `distToSegmentKm(p: LonLat, a: LonLat, b: LonLat): number` (project to local equirectangular plane at `p`'s latitude, then planar distance)
  - `lonLatToXY(p: LonLat, b: Bounds, w: number, h: number): [number, number]` and `xyToLonLat(x: number, y: number, b: Bounds, w: number, h: number): LonLat`

- [ ] **Step 1: Write failing tests**

```ts
it("haversine Bangkok→Hanoi ≈ 990 km", () => {
  expect(haversineKm([100.5018, 13.7563], [105.8342, 21.0278])).toBeCloseTo(990, -1);
});
it("one degree of latitude ≈ 111.2 km", () => {
  expect(haversineKm([100, 0], [100, 1])).toBeCloseTo(111.2, 0);
});
const square: LonLat[] = [[100, 10], [102, 10], [102, 12], [100, 12]];
it("point in polygon", () => {
  expect(pointInPolygons([101, 11], [square])).toBe(true);
  expect(pointInPolygons([103, 11], [square])).toBe(false);
});
it("distance to polygon is 0 inside and edge distance outside", () => {
  expect(distToPolygonsKm([101, 11], [square])).toBe(0);
  expect(distToPolygonsKm([103, 11], [square])).toBeCloseTo(haversineKm([103, 11], [102, 11]), -1);
});
it("xy round-trips", () => {
  const [x, y] = lonLatToXY([100.5, 13.75], VIEWS.asean, 1080, 840);
  const [lon, lat] = xyToLonLat(x, y, VIEWS.asean, 1080, 840);
  expect(lon).toBeCloseTo(100.5, 6); expect(lat).toBeCloseTo(13.75, 6);
});
it("north is up", () => {
  expect(lonLatToXY([100, 20], VIEWS.asean, 100, 100)[1]).toBeLessThan(lonLatToXY([100, 0], VIEWS.asean, 100, 100)[1]);
});
```

- [ ] **Step 2: Run** `npx vitest run app/media/social-studies/coordinate-explorer/geo.test.ts` — expect FAIL (module not found).
- [ ] **Step 3: Implement the functions above in `geo.ts`.**
- [ ] **Step 4: Run the same command** — expect PASS.
- [ ] **Step 5: Commit** `feat(coordinate-explorer): geo math`

---

### Task 2: Mission types and scoring

**Files:**
- Create: `app/media/social-studies/coordinate-explorer/types.ts`, `.../scoring.ts`
- Test: `.../scoring.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces (`types.ts`):
  ```ts
  type Category = "coords" | "line" | "direction" | "place" | "terrain" | "disaster";
  type ViewId = "asean" | "thailand";
  type Target =
    | { kind: "point"; at: LonLat }
    | { kind: "zone"; polygons: LonLat[][] }          // gold zone; several = any of them
    | { kind: "line"; lat: number; onCountry: string }; // ISO A3, land only
  type Mission = {
    id: string; category: Category; level: 1 | 2 | 3; view: ViewId; prompt: string;
    target: Target; rings?: [number, number, number]; hideLabels?: boolean;
    relief?: boolean; hideCoords?: boolean; country?: string; knowledge: string; source: string;
  };
  type Countries = Record<string, LonLat[][]>; // ISO A3 → polygons (outer rings)
  type Medal = "gold" | "silver" | "bronze" | "none";
  type PinScore = { km: number; medal: Medal; points: number };
  ```
- Produces (`scoring.ts`):
  - `DEFAULT_RINGS: Record<ViewId, [number, number, number]>` = asean `[100,300,600]`, thailand `[30,80,150]`
  - `POINTS: Record<Medal, number>` = `{gold:100, silver:70, bronze:40, none:10}`
  - `ringMedal(km: number, rings: [number, number, number]): Medal` (≤ boundary counts as inside)
  - `scorePin(m: Mission, pin: LonLat, countries: Countries): PinScore` — point: haversine; zone: `distToPolygonsKm` (0 = gold); line: if pin not in `countries[onCountry]` → `{km: |lat−target|·111.195, medal:"none", points:10}`, else km = `|lat−target|·111.195` then rings.

- [ ] **Step 1: Write failing tests** — `ringMedal(100,[100,300,600])==="gold"`, `ringMedal(100.1,…)==="silver"`, `ringMedal(601,…)==="none"`; point mission at Bangkok scored with a pin 50 km away on the Thailand view → `{medal:"silver", points:70}`; zone mission with the Task 1 square, pin inside → `{km:0, medal:"gold", points:100}`; `line target off land`: countries `{IDN:[square around [100,0]]}`, pin `[110, 0.2]` (sea) → `points 10, medal "none"`; pin `[101, 0.5]` (on land) → gold.
- [ ] **Step 2: Run** `npx vitest run app/media/social-studies/coordinate-explorer/scoring.test.ts` — expect FAIL.
- [ ] **Step 3: Implement `types.ts` and `scoring.ts`.**
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** `feat(coordinate-explorer): mission types and ring scoring`

---

### Task 3: Deck drawing

**Files:**
- Create: `.../deck.ts`
- Test: `.../deck.test.ts`

**Interfaces:**
- Consumes: `Mission`, `Category` (Task 2).
- Produces: `drawMissions(bank: Mission[], opts: { count: number; categories: Category[]; rng: () => number }): Mission[]` and `countAvailable(bank: Mission[], categories: Category[]): number`.

Rules (spec §5): only ticked categories; no repeats; returns `min(count, available)`; the first three are level 1 when enough level-1 missions exist; never three `coords` missions in a row; later rounds lean harder (sort remaining by level with random tie-break, then repair coords runs by swapping with the next non-coords).

- [ ] **Step 1: Write failing tests** using a synthetic bank of 30 missions (5 per category, mixed levels) and a seeded rng (copy `seeded` from `app/team-obby/course.ts` usage): `draws the requested count without repeats`; `first three are level 1`; `never three coords in a row` over seeds 1–50; `respects categories`; `returns fewer when bank is short` (only `line` ticked, count 10 → length 5).
- [ ] **Step 2: Run** `npx vitest run .../deck.test.ts` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(coordinate-explorer): mission deck with difficulty ramp`

---

### Task 4: Match state

**Files:**
- Create: `.../match.ts`
- Test: `.../match.test.ts`

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces:
  ```ts
  type TeamState = { name: string; color: string; mark: string; score: number; satelliteUsed: boolean };
  type Phase = "intro" | "placing" | "reveal" | "scoreboard" | "podium";
  type RoundResult = PinScore & { team: number; satelliteBonus: number };
  type Game = {
    teams: TeamState[]; missions: Mission[]; round: number; phase: Phase;
    order: number[]; current: number | null; pins: (LonLat | null)[]; draft: LonLat | null;
    history: number[]; satelliteTeam: number | null; results: RoundResult[] | null;
  };
  TEAM_PRESETS: { name: string; color: string; mark: string }[] // 6 entries: แดง ด, ฟ้า ฟ, เขียว ข, เหลือง ล, ม่วง ม, ส้ม ส
  newGame(teams: {name:string;color:string;mark:string}[], missions: Mission[]): Game
  startPlacing(g: Game): Game          // intro → placing; current = order[0]
  setDraft(g: Game, pin: LonLat): Game // placing only, current team only
  confirmPin(g: Game): Game            // draft → pins[current], push history, current = next unplaced in order or null
  selectTeam(g: Game, team: number): Game // any team without a pin; carries no draft
  undoPin(g: Game): Game               // pop history: that team's pin becomes draft, team becomes current; no-op when empty or not placing
  canReveal(g: Game): boolean          // every team has a pin
  reveal(g: Game, countries: Countries): Game // scores, adds points (+30 if satelliteTeam got gold), phase reveal
  toScoreboard(g: Game): Game
  nextRound(g: Game): Game             // round+1, order rotated by one, pins cleared; past last mission → podium
  canUseSatellite(g: Game, team: number): boolean
  useSatellite(g: Game, team: number): Game
  standings(g: Game): number[]         // team indices by score desc, ties keep team order
  ```

- [ ] **Step 1: Write failing tests:** `order rotates each round` (4 teams: round 2 order `[1,2,3,0]`); `pins stay hidden until reveal` (results null while placing); `confirm advances to next unplaced team`; `undo returns last pin as draft and team as current`; `undo no-op after reveal`; `cannot reveal until all placed`; `reveal adds ring points`; `satellite +30 on gold only`; `satellite not usable when all tied`; `satellite usable when last or >150 behind`, `not after own pin is confirmed`, `once per game`; `podium after last mission`.
- [ ] **Step 2: Run** `npx vitest run .../match.test.ts` — FAIL.
- [ ] **Step 3: Implement** (pure functions returning new objects, as `app/team-obby/match.ts` does; invalid phase → return `g` unchanged).
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(coordinate-explorer): match state with hidden pins, undo and satellite card`

---

### Task 5: Map data build

**Files:**
- Create: `scripts/build-geo.mjs`
- Create (generated, committed): `public/geo/sea-50m.json`, `public/geo/land-110m.json`, `public/geo/rivers-50m.json`, `public/geo/relief.webp`

**Interfaces:**
- Produces JSON shapes the app reads:
  - `sea-50m.json`: `{ countries: { iso: string; nameTh: string; label: LonLat; polygons: LonLat[][] }[] }` — every country whose bbox meets the region (+2° margin); coordinates rounded to 3 decimals; Douglas–Peucker tolerance 0.02°.
  - `land-110m.json`: `{ polygons: LonLat[][] }` — whole world, tolerance 0.15° (globe only).
  - `rivers-50m.json`: `{ rivers: { name: string; lines: LonLat[][] }[] }` — rivers crossing the region.
  - `relief.webp`: Natural Earth shaded relief cropped to exactly VIEWS.asean bounds, 1600 px wide, equirectangular (so it overlays the SVG by bounds).

- [ ] **Step 1: Ask the user in chat** before downloading: Natural Earth `ne_50m_admin_0_countries.geojson`, `ne_110m_land.geojson`, `ne_50m_rivers_lake_centerlines.geojson` (github.com/nvkelso/natural-earth-vector, ~1–5 MB each) and `SR_50M.zip` (naturalearthdata.com, ~40 MB). Download into a fresh folder in the scratchpad.
- [ ] **Step 2: Write `scripts/build-geo.mjs`** taking the input folder as `argv[2]`; uses only `node:fs` and `sharp`. Thai country names: a fixed map in the script for the 11 ASEAN members plus China, India, Bangladesh, Taiwan, Australia, Papua New Guinea (names as on `app/media/social-studies/asean-matching/gameData.ts` where present). `label` = a hand-placed point per ASEAN country (largest polygon centroid is wrong for Indonesia/Malaysia).
- [ ] **Step 3: Run** `node scripts/build-geo.mjs <folder>` — expect it to print each file's size; GeoJSON total ≤ ~300 KB, relief ≤ ~250 KB. If over, raise the tolerance; do not drop countries.
- [ ] **Step 4: Open `relief.webp`** and check by eye that Indochina and Borneo sit where the bounds say (Bangkok at ~23.0% from left, ~38.7% from top).
- [ ] **Step 5: Commit** `feat(coordinate-explorer): Natural Earth map data for ASEAN`

---

### Task 6: Map view and touch input

**Files:**
- Create: `.../viewport.ts`, `.../MapView.tsx`, `.../MapView.module.css`
- Test: `.../viewport.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 2, 5.
- Produces:
  - `viewport.ts`: `type Viewport = { bounds: Bounds }`; `zoomAt(v: Viewport, focus: LonLat, factor: number, limits: Bounds): Viewport` (keeps `focus` fixed on screen, clamps to region, min span 4°); `panBy(v: Viewport, dLon: number, dLat: number, limits: Bounds): Viewport`; `type Gesture` reducer `gestureStep(state: GestureState, ev: { type: "down" | "move" | "up" | "cancel"; id: number; at: LonLat }): { state: GestureState; draft?: LonLat | null; viewport?: Viewport }` — one pointer = place/drag draft; a second pointer turns it into pinch/pan and restores the draft held before the touch.
  - `MapView` props: `{ view: ViewId; viewport: Viewport; onViewport(v: Viewport): void; countries; rivers; showLabels: boolean; showRelief: boolean; draft: LonLat | null; draftColor: string; draftMark: string; onDraft(p: LonLat): void; placedCount: number; reveal: null | { mission: Mission; pins: { at: LonLat; color: string; mark: string; score: PinScore }[] }; satelliteHint: string | null /* ISO A3 to highlight */; showCoordsInLoupe: boolean }`.

- [ ] **Step 1: Write failing tests** for `viewport.ts`: `zoom keeps focus fixed`; `cannot pan outside region`; `min span 4°`; `second pointer cancels drag` (down→move sets draft B, second down → draft restored to A, state is pinch); `pin survives resize` (a draft lon/lat maps back to the same lon/lat after `lonLatToXY` at 1024×768 then `xyToLonLat` at 768×1024 of the same bounds).
- [ ] **Step 2: Run** `npx vitest run .../viewport.test.ts` — FAIL.
- [ ] **Step 3: Implement `viewport.ts`.**
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Build `MapView.tsx`** — SVG `viewBox` from viewport bounds; layers in order: sea, relief `<image>` placed by VIEWS.asean bounds (toggle), countries (neighbours faded), rivers, grid (5°; 1° when span < 15°) with edge labels, equator (accent, labelled "0° เส้นศูนย์สูตร"), north arrow, scale bar (km from haversine across the bar), labels (`nameTh`, hidden when `showLabels` false), satellite highlight, hidden-pin count chip ("ปักแล้ว N ทีม"), draft pin, reveal layer. Pointer events on the SVG feed `gestureStep`; `touch-action: none` on the map only; prevent double-tap zoom inside the stage. Loupe: while dragging, a ~80px circle offset above the finger showing the map under it with a crosshair and, if `showCoordsInLoupe`, "13.7°N 100.5°E".
- [ ] **Step 6: Reveal animation** — pins drop in together (transform/opacity, 400 ms), then gold/silver/bronze rings (or zone fill, or highlighted equator segment over Indonesian land for `line`) pulse, then a dashed line grows from each pin to the nearest target point with "{km} กม.", then medal + "+{points}" floats up. Reduced motion: no movement, show final state.
- [ ] **Step 7: Commit** `feat(coordinate-explorer): touch-first SVG map with loupe and reveal`

---

### Task 7: Mission bank

**Files:**
- Create: `.../missions.ts`
- Test: `.../missions.test.ts`

**Interfaces:**
- Consumes: `Mission` (Task 2), `public/geo/sea-50m.json` (Task 5).
- Produces: `MISSIONS: Mission[]` (60), `CATEGORY_LABEL: Record<Category, { th: string; icon: string }>` = coords "อ่านพิกัด 🧭", line "เส้นสำคัญ 🌐", direction "ทิศและมาตราส่วน ➡️", place "หาสถานที่ 📍", terrain "ภูมิประเทศ 🏔️", disaster "ภัยพิบัติ 🌋".

Content: ป.6 Thai and ASEAN geography, per spec §5 counts and examples. Each coordinate from a citable source (Wikipedia/GeoHack coordinates, Royal Thai Survey Department, Natural Earth) written in `source`. Terrain zones are hand-drawn lon/lat polygons, 6–20 vertices, drawn over the Task 5 relief/rivers (e.g. lower Chao Phraya plain from Nakhon Sawan to the Gulf). Disaster zones use `zone` with several polygons. `hideCoords: true` on every `coords` mission; `hideLabels: true` where the prompt asks for a country; `relief: true` on terrain missions where relief does not give the answer away.

- [ ] **Step 1: Write failing tests:** `has 60 missions with spec counts per category`; `ids unique`; `every coordinate inside region`; `point targets fall inside their country` (load `public/geo/sea-50m.json` with `node:fs`, use `pointInPolygons`; only when `country` set); `zones have ≥ 3 vertices`; `knowledge ≤ 120 chars`; `every mission has a source`; `at least 12 level-1 missions` (so deck rule holds for 15 rounds); `line missions target an ISO present in the data`.
- [ ] **Step 2: Run** `npx vitest run .../missions.test.ts` — FAIL.
- [ ] **Step 3: Write the 60 missions.**
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(coordinate-explorer): 60-mission ป.6 geography bank with sources`

---

### Task 8: Game app (setup → play → podium)

**Files:**
- Create: `.../CoordinateExplorerApp.tsx`, `.../CoordinateExplorer.module.css`, `.../TeamRail.tsx`, `.../ControlDock.tsx`

**Interfaces:**
- Consumes: Tasks 2–4, 6, 7; `useStage`; `sfx` (`app/team-obby/sound.ts`); fx (`app/gift-exchange/fx.ts`); `trackToolEvent` (`lib/trackToolEvent.ts`).
- Produces: default export `CoordinateExplorerApp` (no props). Root element carries `data-stage="setup" | "intro" | "placing" | "reveal" | "scoreboard" | "podium"` for the audit script.

- [ ] **Step 1: Setup screen** — teams 2–6 (name editable, colour + mark from `TEAM_PRESETS`), rounds 5/10/15, category chips (all on by default) showing "มี N ข้อในหมวดที่เลือก" from `countAvailable`, timer toggle, big "เริ่มเกม". Tapping "เริ่มเกม" calls `sfx.unlock()`, requests Screen Wake Lock (ignore failure; re-request on `visibilitychange`), `trackToolEvent("coordinate-explorer", "start")`. Fetch `public/geo/*.json` on mount with a loading state and a retry message if it fails.
- [ ] **Step 2: Play layout per shape** (spec §7.1): wide = mission card top, map, `TeamRail` right, `ControlDock` bottom with secondary buttons left ([ย้อน] [ภูมิประเทศ] [ไทย/อาเซียน]) and one primary right whose label follows phase: "ยืนยันหมุด{ทีม}" → "เฉลย" → "ดูคะแนน" → "รอบต่อไป"; portrait = mission, map, horizontal team chips, dock with icon-only secondaries (aria-label) and full-width primary; short = rail shrinks to colour dots + score, mission one line. Layout switches by stage container queries only. Menu ☰ (kc-tap-chrome): เต็มจอ, เสียง, คีย์ลัด, จบเกม (confirm). Portrait one-time hint "หมุนเป็นแนวนอนจะเห็นแผนที่ใหญ่ขึ้น" (dismissible, remembered in sessionStorage).
- [ ] **Step 2b: Round start** — set the viewport to `VIEWS[mission.view]`, relief to `mission.relief ?? false`, labels to `!mission.hideLabels`. Timer (when on): a 30 s ring on the current team chip, `sfx.tick` in the last 5 s and "หมดเวลา" at 0; it never auto-confirms or penalises, the teacher decides (planner's call, spec is silent).
- [ ] **Step 3: Team rail** — status per team "กำลังปัก / ปักแล้ว / รอ", tap a waiting team = `selectTeam`; satellite button 🛰️ on a team only when `canUseSatellite`; scoreboard phase animates bars re-ordering (FLIP, transform only).
- [ ] **Step 4: Keyboard** — Space/Esc skip intro; Space confirm/next; Enter reveal; 1–6 select team; Ctrl/Cmd+Z undo; T relief; F fullscreen; M mute; ? shortcuts sheet. Ignore keys while focus is in a text input.
- [ ] **Step 5: Knowledge box and podium** — knowledge text after the reveal animation; podium top 3 with `fireworks` + `sfx.win`, `trackToolEvent("coordinate-explorer", "finish")`, buttons "เล่นอีกครั้ง" (same teams, new draw) and "ตั้งค่าใหม่".
- [ ] **Step 6: Run** `npm run typecheck` and `npm run lint` — expect no errors.
- [ ] **Step 7: Commit** `feat(coordinate-explorer): game app with touch layout, rail, dock and podium`

---

### Task 9: Globe intro

**Files:**
- Create: `.../globe/GlobeIntro.tsx`, `.../globe/scene.ts`

**Interfaces:**
- Consumes: `land-110m.json` polygons, target `Bounds` of the round's view.
- Produces: `GlobeIntro` props `{ land: LonLat[][]; view: Bounds; onDone(): void }`; lazily imported with `next/dynamic` (`ssr:false`).

- [ ] **Step 1: Build `scene.ts`** — one plane geometry 128×64 segments whose vertices hold both a sphere position and an equirectangular plane position; land drawn into a canvas texture once; timeline ~2.5 s: spin toward ASEAN (0–1.2 s), equator glow, morph sphere→plane (1.2–2.1 s) ending framed exactly on `view`, then `onDone`. `devicePixelRatio` capped at 2; dispose geometry, material, texture and renderer on unmount.
- [ ] **Step 2: Fallbacks** — no WebGL, `reducedMotion()`, or first 20 frames averaging < 30 fps → skip to `onDone` with a 300 ms fade. Tap anywhere / Space / Esc skips.
- [ ] **Step 3: Wire into the app** for phase `intro`; the SVG map fades in under it so the hand-off has no jump.
- [ ] **Step 4: Run** `npm run typecheck` — no errors.
- [ ] **Step 5: Commit** `feat(coordinate-explorer): globe-to-map intro`

---

### Task 10: Page, registration, cover

**Files:**
- Create: `app/media/social-studies/coordinate-explorer/page.tsx`, `scripts/make-coordinate-explorer-cover.mjs`, `public/assets/game-covers/coordinate-explorer.webp`
- Modify: `app/media/social-studies/data.ts` (MEDIA, CASES, FAQS), `scripts/audit-games.mjs` (new entry)

- [ ] **Step 1: `page.tsx`** following `app/media/social-studies/krathong/page.tsx`: metadata (title "เกมนักสำรวจตามพิกัด ภูมิศาสตร์ ป.6 ละติจูด ลองจิจูด | khuncool"), canonical, JSON-LD (BreadcrumbList + WebApplication with `teaches` เส้นละติจูดและลองจิจูด / การใช้แผนที่และลูกโลก / ลักษณะทางกายภาพของไทยและอาเซียน, educationalLevel "ประถมศึกษาปีที่ 5–6"), breadcrumb, h1 "นักสำรวจตามพิกัด 🗺️", one-paragraph intro, the app, a short "วิธีเล่น" (4 steps incl. using an iPad mirrored to the projector and "เพิ่มไปยังหน้าจอโฮม" for iPhone), related links.
- [ ] **Step 2: Register** in `MEDIA` (topic "ภูมิศาสตร์", icon "🗺️", grade "ป.5–ป.6", time "25–35 นาที", status "เล่นได้แล้ว", image `/assets/game-covers/coordinate-explorer.webp`); add 3 `CASES` ("กำลังสอนละติจูดลองจิจูด", "อยากให้เด็กอ่านแผนที่เป็น", "สอนภูมิประเทศไทยและอาเซียน") and 1 FAQ about using an iPad.
- [ ] **Step 3: Audit entry** in `scripts/audit-games.mjs`: path, screens `setup`, `placing` (enter: click /เริ่มเกม/, skip intro, expect `[data-stage="placing"]`), `reveal` (place by clicking the map centre for each team, click /เฉลย/).
- [ ] **Step 4: Cover script** modelled on `scripts/make-team-obby-cover.mjs`, capturing the reveal screen; run with the dev server; output 960×540 webp.
- [ ] **Step 5: Run** `npm run typecheck && npm run lint && npm test` — all pass.
- [ ] **Step 6: Commit** `feat(coordinate-explorer): page, media registration, cover and audit entry`

---

### Task 11: Verify on real sizes and polish

- [ ] **Step 1:** Start the dev server via preview_start; open the page; play a full 5-round game with mouse; check console has no errors.
- [ ] **Step 2:** Run `node scripts/audit-games.mjs coordinate-explorer` and `node scripts/audit-games.mjs --size=1024x768 coordinate-explorer`, `--size=1180x820`, `--size=820x1180`, `--size=390x844`, `--size=844x390`, `--size=1280x720`, `--size=1920x1080` — expect no failures; open every screenshot and check balance, legibility from "back of room" (mission text, team rail) and that nothing reveals an answer.
- [ ] **Step 3:** Touch check in the browser pane at tablet and mobile presets: tap-place, drag with loupe, two-finger zoom does not place a pin, double-tap does not zoom the page, rotate mid-round keeps pins.
- [ ] **Step 4:** Run `.claude/skills/impeccable/scripts/impeccable detect --json --changed`; fix findings; do an impeccable `polish` pass on the play and reveal screens.
- [ ] **Step 5:** `npm run typecheck && npm run lint && npm test && npm run build` — all pass.
- [ ] **Step 6: Commit** `polish(coordinate-explorer): fixes from device audit`
