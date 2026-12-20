import { describe, expect, it } from "vitest";
import type { LonLat } from "./geo";
import {
  TEAM_PRESETS, canReveal, canUseSatellite, confirmPin, newGame, nextRound, reveal, selectTeam,
  setDraft, standings, startPlacing, toScoreboard, undoPin, useSatellite, type Game,
} from "./match";
import type { Mission } from "./types";

const at: LonLat = [100, 13];
const far: LonLat = [130, 13];
const mission = (id: string): Mission => ({
  id, category: "place", level: 1, view: "asean", prompt: id, target: { kind: "point", at }, knowledge: "", source: "",
});
const missions = [mission("a"), mission("b"), mission("c")];
const four = () => newGame(TEAM_PRESETS.slice(0, 4), missions);

/** Every team in turn places `pins[i]` (by turn order) and confirms. */
function placeAll(g: Game, pins: LonLat[]): Game {
  for (const p of pins) g = confirmPin(setDraft(g, p));
  return g;
}

describe("match", () => {
  it("has six presets with letters", () => {
    expect(TEAM_PRESETS).toHaveLength(6);
    expect(TEAM_PRESETS.every((t) => t.mark.length > 0)).toBe(true);
  });
  it("starts in intro, then the first team in order places", () => {
    const g = startPlacing(four());
    expect(g.phase).toBe("placing");
    expect(g.current).toBe(0);
  });
  it("confirm advances to next unplaced team", () => {
    let g = startPlacing(four());
    g = confirmPin(setDraft(g, at));
    expect(g.current).toBe(1);
    expect(g.draft).toBeNull();
    expect(g.pins[0]).toEqual(at);
  });
  it("confirm without a draft does nothing", () => {
    const g = startPlacing(four());
    expect(confirmPin(g)).toBe(g);
  });
  it("pins stay hidden until reveal", () => {
    const g = placeAll(startPlacing(four()), [at, at, at]);
    expect(g.results).toBeNull();
    expect(canReveal(g)).toBe(false);
  });
  it("cannot reveal until all placed", () => {
    const g = placeAll(startPlacing(four()), [at, at, at]);
    expect(reveal(g, {})).toBe(g);
    expect(canReveal(placeAll(g, [at]))).toBe(true);
  });
  it("selectTeam jumps to a team still waiting", () => {
    let g = selectTeam(startPlacing(four()), 2);
    expect(g.current).toBe(2);
    g = confirmPin(setDraft(g, at));
    expect(g.current).toBe(0);
    expect(selectTeam(g, 2)).toBe(g);
  });
  it("undo returns last pin as draft and team as current", () => {
    let g = placeAll(startPlacing(four()), [at, far]);
    g = undoPin(g);
    expect(g.current).toBe(1);
    expect(g.draft).toEqual(far);
    expect(g.pins[1]).toBeNull();
    g = undoPin(g);
    expect(g.current).toBe(0);
    expect(g.draft).toEqual(at);
  });
  it("undo with nothing placed is a no-op", () => {
    const g = startPlacing(four());
    expect(undoPin(g)).toBe(g);
  });
  it("undo no-op after reveal", () => {
    const g = reveal(placeAll(startPlacing(four()), [at, at, at, at]), {});
    expect(undoPin(g)).toBe(g);
  });
  it("reveal adds ring points", () => {
    const g = reveal(placeAll(startPlacing(four()), [at, far, at, at]), {});
    expect(g.phase).toBe("reveal");
    expect(g.teams.map((t) => t.score)).toEqual([100, 10, 100, 100]);
    expect(g.results?.find((r) => r.team === 1)?.medal).toBe("none");
  });
  it("order rotates each round", () => {
    let g = reveal(placeAll(startPlacing(four()), [at, at, at, at]), {});
    g = nextRound(toScoreboard(g));
    expect(g.round).toBe(1);
    expect(g.order).toEqual([1, 2, 3, 0]);
    expect(g.pins.every((p) => p === null)).toBe(true);
    expect(g.phase).toBe("intro");
    expect(startPlacing(g).current).toBe(1);
  });
  it("podium after last mission", () => {
    let g = four();
    for (let r = 0; r < missions.length; r++) g = nextRound(toScoreboard(reveal(placeAll(startPlacing(g), [at, at, at, at]), {})));
    expect(g.phase).toBe("podium");
  });
  it("standings by score, ties keep team order", () => {
    const g = reveal(placeAll(startPlacing(four()), [far, at, far, at]), {});
    expect(standings(g)).toEqual([1, 3, 0, 2]);
  });
});

describe("satellite card", () => {
  it("satellite not usable when all tied", () => {
    expect(canUseSatellite(startPlacing(four()), 0)).toBe(false);
  });
  function behind(): Game {
    // team 1 misses round 1 → last; next round starts with team 1 in order.
    return startPlacing(nextRound(toScoreboard(reveal(placeAll(startPlacing(four()), [at, far, at, at]), {}))));
  }
  it("satellite usable when last", () => {
    const g = behind();
    expect(canUseSatellite(g, 1)).toBe(true);
    expect(canUseSatellite(g, 0)).toBe(false);
  });
  it("usable when more than 150 behind the leader even if not last", () => {
    const g = behind();
    const scored: Game = { ...g, teams: g.teams.map((t, i) => ({ ...t, score: [400, 0, 240, 260][i] })) };
    expect(canUseSatellite(scored, 2)).toBe(true);
    expect(canUseSatellite(scored, 3)).toBe(false);
  });
  it("not after own pin is confirmed", () => {
    const g = confirmPin(setDraft(behind(), at));
    expect(canUseSatellite(g, 1)).toBe(false);
  });
  it("satellite +30 on gold only", () => {
    let g = useSatellite(behind(), 1);
    expect(g.satelliteTeam).toBe(1);
    // order is [1,2,3,0]
    g = reveal(placeAll(g, [at, at, at, at]), {});
    expect(g.teams[1].score).toBe(10 + 100 + 30);
    expect(g.results?.find((r) => r.team === 1)?.satelliteBonus).toBe(30);

    let miss = useSatellite(behind(), 1);
    miss = reveal(placeAll(miss, [far, at, at, at]), {});
    expect(miss.teams[1].score).toBe(10 + 10);
  });
  it("once per game", () => {
    const g = useSatellite(behind(), 1);
    expect(g.teams[1].satelliteUsed).toBe(true);
    const later = startPlacing(nextRound(toScoreboard(reveal(placeAll(g, [far, at, at, at]), {}))));
    expect(canUseSatellite(later, 1)).toBe(false);
    expect(useSatellite(later, 1)).toBe(later);
  });
});
