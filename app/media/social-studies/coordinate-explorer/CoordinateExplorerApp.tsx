"use client";

/*
 * นักสำรวจตามพิกัด: a projector game the teacher runs from one device
 * (usually an iPad mirrored to the projector), so everything the teacher
 * touches is also what the class sees. Every keyboard shortcut has an
 * on-screen button; keys are a convenience for laptops.
 *
 * State lives in match.ts; this file wires it to the screen, the map, sound,
 * the wake lock and the keyboard.
 */

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fireworks, clearFx } from "@/app/gift-exchange/fx";
import { sfx } from "@/app/team-obby/sound";
import { trackToolEvent } from "@/lib/trackToolEvent";
import { useStage } from "../../_stage/useStage";
import ControlDock from "./ControlDock";
import { countAvailable, drawMissions } from "./deck";
import type { Bounds, LonLat } from "./geo";
import { loadGeo, type GeoBundle } from "./geo-data";
import { answerPoint, satelliteHint } from "./hint";
import {
  TEAM_PRESETS, canReveal, canUseSatellite, confirmPin, newGame, nextRound, reveal, selectTeam,
  setDraft, standings, startPlacing, toScoreboard, undoPin, useSatellite as applySatellite, type Game,
} from "./match";
import MapView, { viewFor } from "./MapView";
import { CATEGORY_LABEL, MISSIONS } from "./missions";
import TeamRail from "./TeamRail";
import type { Category, ViewId } from "./types";
import styles from "./CoordinateExplorer.module.css";

const GlobeIntro = dynamic(() => import("./globe/GlobeIntro"), { ssr: false });

const TOOL = "coordinate-explorer";
const ALL_CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];
const ROUND_CHOICES = [5, 10, 15] as const;
const TURN_SECONDS = 30;
const KNOWLEDGE_DELAY = 1300;

type Settings = { teams: number; names: string[]; rounds: number; categories: Category[]; timer: boolean };

const defaultSettings: Settings = {
  teams: 4,
  names: TEAM_PRESETS.map((t) => t.name),
  rounds: 10,
  categories: ALL_CATEGORIES,
  timer: false,
};

type WakeLockSentinelLike = { release(): Promise<void> };

export default function CoordinateExplorerApp() {
  const { isFull, stageProps, toggle } = useStage<HTMLDivElement>();
  const fxRef = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<GeoBundle | null>(null);
  const [geoError, setGeoError] = useState(false);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [game, setGame] = useState<Game | null>(null);
  const [aspect, setAspect] = useState(16 / 10);
  const [view, setView] = useState<ViewId>("asean");
  // A pan/zoom only holds for the view, box shape and round it was made in;
  // any of those changing falls back to the fitted view.
  const [panned, setPanned] = useState<{ key: string; bounds: Bounds } | null>(null);
  const [relief, setRelief] = useState(false);
  const [muted, setMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [knowledge, setKnowledge] = useState(false);
  const [rotateDismissed, setRotateDismissed] = useState(false);
  const [hint, setHint] = useState<{ center: LonLat; km: number; color: string } | null>(null);
  const [prevRanks, setPrevRanks] = useState<number[] | null>(null);
  const wakeLock = useRef<WakeLockSentinelLike | null>(null);

  const play = useCallback((name: keyof typeof sfx) => {
    if (!muted) sfx[name]();
  }, [muted]);

  useEffect(() => {
    loadGeo().then(setGeo, () => setGeoError(true));
  }, []);
  const retryGeo = useCallback(() => {
    setGeoError(false);
    loadGeo().then(setGeo, () => setGeoError(true));
  }, []);

  const mission = game ? game.missions[game.round] : null;

  const onAspect = useCallback((a: number) => setAspect((old) => (Math.abs(old - a) > 0.01 ? a : old)), []);
  const viewKey = `${view}:${aspect.toFixed(3)}:${game?.round ?? -1}`;
  const viewport = panned?.key === viewKey ? panned.bounds : viewFor(view, aspect);
  const setViewport = useCallback((b: Bounds) => setPanned({ key: viewKey, bounds: b }), [viewKey]);

  /** Round start: the mission picks the view, relief and labels. Called by whatever opens a round. */
  const openRound = useCallback((g: Game) => {
    const m = g.missions[g.round];
    if (m) {
      setView(m.view);
      setRelief(!!m.relief);
    }
    setHint(null);
    setKnowledge(false);
    setPanned(null);
  }, []);

  // Screen Wake Lock: the iPad must not dim mid-lesson. Re-requested when the
  // page comes back, because the system releases it on hide.
  const requestWake = useCallback(async () => {
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<WakeLockSentinelLike> } }).wakeLock;
      if (wl) wakeLock.current = await wl.request("screen");
    } catch {
      /* not supported or refused: nothing to do */
    }
  }, []);
  useEffect(() => {
    if (!game) return;
    const onVis = () => document.visibilityState === "visible" && void requestWake();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [game, requestWake]);
  useEffect(() => () => void wakeLock.current?.release().catch(() => {}), []);

  // Knowledge box appears once the reveal animation has played.
  useEffect(() => {
    if (game?.phase !== "reveal") return;
    const id = window.setTimeout(() => setKnowledge(true), KNOWLEDGE_DELAY);
    return () => window.clearTimeout(id);
  }, [game?.phase, game?.round]);

  // Podium celebration, once per game: fired by the move onto the podium,
  // not by an effect, so toggling sound there cannot replay it or log again.
  const celebrate = useCallback(() => {
    play("win");
    fireworks(fxRef.current, 7);
    trackToolEvent(TOOL, "finish");
  }, [play]);
  const clearCelebration = useCallback(() => clearFx(fxRef.current), []);

  const rotateHint = !!game && aspect < 0.9 && !rotateDismissed;

  const available = useMemo(() => countAvailable(MISSIONS, settings.categories), [settings.categories]);

  const start = useCallback(() => {
    if (!geo || available === 0) return;
    sfx.unlock();
    void requestWake();
    trackToolEvent(TOOL, "start");
    const teams = TEAM_PRESETS.slice(0, settings.teams).map((t, i) => ({ ...t, name: settings.names[i]?.trim() || t.name }));
    const missions = drawMissions(MISSIONS, { count: settings.rounds, categories: settings.categories, rng: Math.random });
    const g = newGame(teams, missions);
    setGame(g);
    openRound(g);
    setPrevRanks(null);
    play("go");
  }, [geo, available, settings, requestWake, play, openRound]);

  const update = useCallback((f: (g: Game) => Game) => setGame((g) => (g ? f(g) : g)), []);

  const beginPlacing = useCallback(() => {
    update(startPlacing);
    play("beep");
  }, [update, play]);

  const doConfirm = useCallback(() => {
    if (!game?.draft) return;
    update(confirmPin);
    play("land");
  }, [game, update, play]);

  const doReveal = useCallback(() => {
    if (!game || !geo || !canReveal(game)) return;
    setPrevRanks(standings(game));
    setGame(reveal(game, geo.countries));
    setHint(null);
    play("bounce");
    window.setTimeout(() => play("correct"), 650);
  }, [game, geo, play]);

  const doScoreboard = useCallback(() => {
    update(toScoreboard);
    play("checkpoint");
  }, [update, play]);

  const doNext = useCallback(() => {
    if (!game) return;
    const g = nextRound(game);
    setGame(g);
    openRound(g);
    if (g.phase === "podium") celebrate();
  }, [game, openRound, celebrate]);

  const doUndo = useCallback(() => update(undoPin), [update]);

  // Stable on purpose: TurnClock restarts its one-second wait whenever this
  // changes, so a new function per render froze the clock while a pin was dragged.
  const onTurnTick = useCallback((left: number) => play(left === 0 ? "timeout" : "tick"), [play]);

  const doSatellite = useCallback(
    (team: number) => {
      if (!game || !mission || !canUseSatellite(game, team)) return;
      setGame(applySatellite(game, team));
      setHint({ ...satelliteHint(mission, Math.random), color: game.teams[team].color });
      play("bounce");
    },
    [game, mission, play],
  );

  const toggleView = useCallback(() => setView((v) => (v === "asean" ? "thailand" : "asean")), []);

  const endGame = useCallback(() => {
    clearCelebration();
    setConfirmEnd(false);
    setMenuOpen(false);
    setGame(null);
    void wakeLock.current?.release().catch(() => {});
  }, [clearCelebration]);

  const playAgain = useCallback(() => {
    if (!game) return;
    const missions = drawMissions(MISSIONS, { count: settings.rounds, categories: settings.categories, rng: Math.random });
    clearCelebration();
    const g = newGame(game.teams.map(({ name, color, mark }) => ({ name, color, mark })), missions);
    setGame(g);
    openRound(g);
    setPrevRanks(null);
  }, [game, settings, openRound, clearCelebration]);

  // The one primary action, by phase.
  const primary = useMemo(() => {
    if (!game) return null;
    if (game.phase === "intro") return { label: "เริ่มปักหมุด", onClick: beginPlacing };
    if (game.phase === "placing") {
      if (game.current !== null) {
        const t = game.teams[game.current];
        return {
          label: `ยืนยันหมุด${t.name}`,
          onClick: doConfirm,
          disabled: !game.draft,
          hint: game.draft ? undefined : "แตะแผนที่เพื่อปักหมุด",
        };
      }
      return { label: "เฉลย", onClick: doReveal, disabled: !canReveal(game) };
    }
    if (game.phase === "reveal") return { label: "ดูคะแนน", onClick: doScoreboard };
    if (game.phase === "scoreboard") {
      return { label: game.round + 1 >= game.missions.length ? "ดูผลรวม" : "รอบต่อไป", onClick: doNext };
    }
    return null;
  }, [game, beginPlacing, doConfirm, doReveal, doScoreboard, doNext]);

  // Keyboard: conveniences only, every one has a button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (!game) return;
      const k = e.key;
      // An open dialog or menu owns the keyboard: Esc closes it, nothing reaches the game behind.
      if (confirmEnd || keysOpen || menuOpen) {
        if (k === "Escape") {
          setConfirmEnd(false);
          setKeysOpen(false);
          setMenuOpen(false);
        }
        return;
      }
      // Enter on a focused button already clicks it; acting here too would run the action twice.
      if (k === "Enter" && el?.tagName === "BUTTON") return;
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "z") {
        e.preventDefault();
        doUndo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === " " || (k === "Escape" && game.phase === "intro")) {
        if (k === " ") e.preventDefault();
        if (game.phase === "placing" && game.current === null) return;
        primary?.onClick();
      } else if (k === "Enter") {
        if (game.phase === "placing" && canReveal(game)) {
          e.preventDefault();
          doReveal();
        }
      } else if (/^[1-6]$/.test(k)) {
        update((g) => selectTeam(g, Number(k) - 1));
      } else if (k === "t" || k === "T") setRelief((r) => !r);
      else if (k === "f" || k === "F") void toggle();
      else if (k === "m" || k === "M") setMuted((m) => !m);
      else if (k === "?") setKeysOpen((o) => !o);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [game, primary, doUndo, doReveal, update, toggle, confirmEnd, keysOpen, menuOpen]);

  const stage = !game ? "setup" : game.phase;
  const order = game ? standings(game) : [];
  const rankOf = (o: number[]) => o.reduce<number[]>((acc, team, rank) => ((acc[team] = rank), acc), []);
  const ranksNow = rankOf(order);
  const ranksBefore = prevRanks ? rankOf(prevRanks) : ranksNow;

  return (
    <div {...stageProps} className="kc-stage">
      <div className={`kc-stage-body ${styles.shell}`} data-stage={stage}>
        {!game ? (
          <Setup
            settings={settings}
            onChange={setSettings}
            available={available}
            ready={!!geo}
            error={geoError}
            onRetry={retryGeo}
            onStart={start}
            isFull={isFull}
            onFull={toggle}
          />
        ) : (
          <>
            <header className={styles.top}>
              <span className={styles.round}>
                รอบ {Math.min(game.round + 1, game.missions.length)}/{game.missions.length}
              </span>
              {mission && game.phase !== "podium" && (
                <p className={styles.mission}>
                  <span className={styles.catChip}>
                    {CATEGORY_LABEL[mission.category].icon} {CATEGORY_LABEL[mission.category].th}
                  </span>
                  <span className={styles.prompt}>{mission.prompt}</span>
                </p>
              )}
              <button type="button" className={`${styles.menuBtn} kc-tap-chrome`} onClick={() => void toggle()} aria-label={isFull ? "ออกจากเต็มจอ" : "เต็มจอ"} title={isFull ? "ออกจากเต็มจอ" : "เต็มจอ"}>
                ⛶
              </button>
              <button type="button" className={`${styles.menuBtn} kc-tap-chrome`} onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label="เมนู">
                ☰
              </button>
              {menuOpen && (
                <div className={styles.menu} role="menu">
                  <button type="button" role="menuitem" className="kc-tap" onClick={() => setMuted((m) => !m)}>{muted ? "🔇 เปิดเสียง" : "🔊 ปิดเสียง"}</button>
                  <button type="button" role="menuitem" className="kc-tap" onClick={() => { setKeysOpen(true); setMenuOpen(false); }}>⌨ คีย์ลัด</button>
                  <button type="button" role="menuitem" className={`kc-tap ${styles.danger}`} onClick={() => { setConfirmEnd(true); setMenuOpen(false); }}>จบเกม</button>
                </div>
              )}
            </header>

            <div className={styles.mapArea}>
              {geo && (
                <MapView
                  geo={geo}
                  viewport={viewport}
                  onViewport={setViewport}
                  showLabels={!mission?.hideLabels}
                  showRelief={relief}
                  canPlace={game.phase === "placing" && game.current !== null}
                  draft={game.draft}
                  draftColor={game.current !== null ? game.teams[game.current].color : "#1a1d26"}
                  draftMark={game.current !== null ? game.teams[game.current].mark : ""}
                  onDraft={(p) => update((g) => setDraft(g, p))}
                  placedCount={game.pins.filter(Boolean).length}
                  reveal={
                    (game.phase === "reveal" || game.phase === "scoreboard") && mission && game.results
                      ? {
                          mission,
                          pins: game.results.map((r) => ({
                            at: game.pins[r.team] as LonLat,
                            color: game.teams[r.team].color,
                            mark: game.teams[r.team].mark,
                            score: r,
                            satellite: r.satelliteBonus > 0,
                          })),
                        }
                      : null
                  }
                  satelliteHint={game.phase === "placing" ? hint : null}
                  showCoordsInLoupe={!mission?.hideCoords}
                  onAspect={onAspect}
                />
              )}

              {game.phase === "intro" && mission && (
                <div className={styles.introLayer}>
                  <GlobeIntro key={game.round} land={geo?.land.polygons ?? []} view={viewFor(mission.view, aspect)} onDone={beginPlacing} />
                  <button type="button" className={styles.introCard} onClick={beginPlacing}>
                    <span className={styles.introRound}>รอบที่ {game.round + 1}</span>
                    <span className={styles.introCat}>{CATEGORY_LABEL[mission.category].icon} {CATEGORY_LABEL[mission.category].th}</span>
                    <span className={styles.introPrompt}>{mission.prompt}</span>
                    <span className={styles.introSkip}>แตะเพื่อเริ่ม</span>
                  </button>
                </div>
              )}

              {game.phase === "reveal" && knowledge && mission && (
                <div
                  className={`${styles.knowledge} ${(viewport.north - answerPoint(mission)[1]) / (viewport.north - viewport.south) > 0.5 ? styles.knowledgeTop : ""}`}
                  role="status"
                >
                  <span aria-hidden="true">💡</span> {mission.knowledge}
                </div>
              )}

              {game.phase === "scoreboard" && (
                <div className={styles.board} role="status" aria-label="คะแนนรวม">
                  <h2 className={styles.boardTitle}>คะแนนรวมหลังรอบ {game.round + 1}</h2>
                  <ol className={styles.bars} style={{ "--rows": game.teams.length } as React.CSSProperties}>
                    {game.teams.map((t, i) => {
                      const max = Math.max(1, ...game.teams.map((x) => x.score));
                      return (
                        <li key={i} className={styles.bar} style={{ "--rank": ranksNow[i], "--from": ranksBefore[i], "--team": t.color, "--w": `${Math.max(6, (t.score / max) * 100)}%` } as React.CSSProperties}>
                          <span className={styles.barMark}>{t.mark}</span>
                          <span className={styles.barName}>{t.name}</span>
                          <span className={styles.barTrack}><span className={styles.barFill} /></span>
                          <span className={styles.barScore}>{t.score}</span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              {rotateHint && (
                <button type="button" className={styles.toast} onClick={() => setRotateDismissed(true)}>
                  หมุนเป็นแนวนอนจะเห็นแผนที่ใหญ่ขึ้น ✕
                </button>
              )}
            </div>

            <TeamRail
              game={game}
              canSatellite={(i) => canUseSatellite(game, i)}
              onSelect={(i) => update((g) => selectTeam(g, i))}
              onSatellite={doSatellite}
              turnSeconds={settings.timer ? TURN_SECONDS : null}
              onTick={onTurnTick}
            />

            <ControlDock
              primary={primary}
              canUndo={game.phase === "placing" && game.history.length > 0}
              onUndo={doUndo}
              relief={relief}
              onRelief={() => setRelief((r) => !r)}
              view={view}
              onView={toggleView}
            />

            {game.phase === "podium" && (
              <div className={styles.podium} role="dialog" aria-label="ผลการแข่งขัน">
                <h2 className={styles.podiumTitle}>🏆 นักสำรวจยอดเยี่ยม</h2>
                <ol className={styles.steps}>
                  {[1, 0, 2].map((rank) => {
                    const team = order[rank];
                    if (team === undefined) return <li key={rank} className={styles.stepEmpty} />;
                    const t = game.teams[team];
                    return (
                      <li key={rank} className={styles.step} style={{ "--team": t.color, "--h": [100, 74, 56][rank] + "%" } as React.CSSProperties}>
                        <span className={styles.stepMark}>{t.mark}</span>
                        <span className={styles.stepName}>{t.name}</span>
                        <span className={styles.stepScore}>{t.score} คะแนน</span>
                        <span className={styles.stepBlock}>{rank + 1}</span>
                      </li>
                    );
                  })}
                </ol>
                <div className={styles.podiumActions}>
                  <button type="button" className={`${styles.primary} kc-tap`} onClick={playAgain}>เล่นอีกครั้ง</button>
                  <button type="button" className={`${styles.secondary} kc-tap`} onClick={endGame}>ตั้งค่าใหม่</button>
                </div>
              </div>
            )}

            {confirmEnd && (
              <div className={styles.scrim} role="dialog" aria-modal="true" aria-label="จบเกม">
                <div className={styles.dialog}>
                  <p>จบเกมตอนนี้? คะแนนจะหายทั้งหมด</p>
                  <div className={styles.dialogActions}>
                    <button type="button" className={`${styles.secondary} kc-tap`} onClick={() => setConfirmEnd(false)}>เล่นต่อ</button>
                    <button type="button" className={`${styles.primary} ${styles.primaryDanger} kc-tap`} onClick={endGame}>จบเกม</button>
                  </div>
                </div>
              </div>
            )}

            {keysOpen && (
              <div className={styles.scrim} role="dialog" aria-modal="true" aria-label="คีย์ลัด" onClick={() => setKeysOpen(false)}>
                <div className={styles.dialog}>
                  <dl className={styles.keys}>
                    <dt>Space</dt><dd>ข้ามอินโทร / ยืนยัน / ไปต่อ</dd>
                    <dt>Enter</dt><dd>เฉลย</dd>
                    <dt>1–6</dt><dd>เลือกทีม</dd>
                    <dt>Ctrl+Z</dt><dd>ย้อนหมุด</dd>
                    <dt>T</dt><dd>ภูมิประเทศ</dd>
                    <dt>F / M</dt><dd>เต็มจอ / เสียง</dd>
                  </dl>
                  <button type="button" className={`${styles.secondary} kc-tap`} onClick={() => setKeysOpen(false)}>ปิด</button>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={fxRef} className={styles.fx} aria-hidden="true" />
      </div>
    </div>
  );
}

function Setup({
  settings, onChange, available, ready, error, onRetry, onStart, isFull, onFull,
}: {
  settings: Settings; onChange(s: Settings): void; available: number; ready: boolean; error: boolean;
  onRetry(): void; onStart(): void; isFull: boolean; onFull(): void;
}) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const toggleCat = (c: Category) =>
    set({ categories: settings.categories.includes(c) ? settings.categories.filter((x) => x !== c) : [...settings.categories, c] });
  const short = available < settings.rounds;
  return (
    <div className={styles.setup}>
      <button type="button" className={`${styles.setupFull} kc-tap-chrome`} onClick={onFull} aria-label={isFull ? "ออกจากเต็มจอ" : "เต็มจอ"}>⛶</button>
      <div className={styles.setupHead}>
        <span className={styles.setupIcon} aria-hidden="true">🧭</span>
        <h2 className={styles.setupTitle}>นักสำรวจตามพิกัด</h2>
        <p className={styles.setupSub}>ทีมผลัดกันปักหมุดบนแผนที่อาเซียน หมุดซ่อนไว้จนเฉลยพร้อมกัน ใกล้กว่าได้คะแนนมากกว่า</p>
      </div>

      <div className={styles.setupGrid}>
        <section className={styles.field}>
          <h3 className={styles.fieldLabel}>ทีม</h3>
          <div className={styles.stepper}>
            <button type="button" className="kc-tap" onClick={() => set({ teams: Math.max(2, settings.teams - 1) })} disabled={settings.teams <= 2} aria-label="ลดจำนวนทีม">−</button>
            <span aria-live="polite">{settings.teams} ทีม</span>
            <button type="button" className="kc-tap" onClick={() => set({ teams: Math.min(6, settings.teams + 1) })} disabled={settings.teams >= 6} aria-label="เพิ่มจำนวนทีม">+</button>
          </div>
          <ul className={styles.teamInputs}>
            {TEAM_PRESETS.slice(0, settings.teams).map((t, i) => (
              <li key={i} style={{ "--team": t.color } as React.CSSProperties}>
                <span className={styles.teamMark} aria-hidden="true">{t.mark}</span>
                <input
                  aria-label={`ชื่อทีมที่ ${i + 1}`}
                  value={settings.names[i] ?? ""}
                  maxLength={16}
                  onChange={(e) => set({ names: settings.names.map((n, k) => (k === i ? e.target.value : n)) })}
                />
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.field}>
          <h3 className={styles.fieldLabel}>จำนวนรอบ</h3>
          <div className={styles.segmented} role="radiogroup" aria-label="จำนวนรอบ">
            {ROUND_CHOICES.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={settings.rounds === n} className="kc-tap" onClick={() => set({ rounds: n })}>
                {n} รอบ
              </button>
            ))}
          </div>

          <h3 className={styles.fieldLabel}>หมวดภารกิจ</h3>
          <div className={styles.cats}>
            {ALL_CATEGORIES.map((c) => (
              <button key={c} type="button" aria-pressed={settings.categories.includes(c)} className={`${styles.cat} kc-tap`} onClick={() => toggleCat(c)}>
                {CATEGORY_LABEL[c].icon} {CATEGORY_LABEL[c].th}
              </button>
            ))}
          </div>
          <p className={`${styles.note} ${short ? styles.noteWarn : ""}`}>
            {available === 0 ? "เลือกอย่างน้อย 1 หมวด" : short ? `มี ${available} ข้อในหมวดที่เลือก จะเล่น ${available} รอบ` : `มี ${available} ข้อในหมวดที่เลือก`}
          </p>

          <button type="button" aria-pressed={settings.timer} className={`${styles.cat} kc-tap`} onClick={() => set({ timer: !settings.timer })}>
            ⏱ จับเวลาทีมละ {TURN_SECONDS} วินาที
          </button>
        </section>
      </div>

      <div className={styles.setupFoot}>
        {error ? (
          <p className={styles.noteWarn}>
            โหลดแผนที่ไม่สำเร็จ <button type="button" className={`${styles.secondary} kc-tap`} onClick={onRetry}>ลองอีกครั้ง</button>
          </p>
        ) : (
          <button type="button" className={`${styles.primary} ${styles.startBtn} kc-tap`} onClick={onStart} disabled={!ready || available === 0}>
            {ready ? "เริ่มเกม" : "กำลังโหลดแผนที่…"}
          </button>
        )}
      </div>
    </div>
  );
}
