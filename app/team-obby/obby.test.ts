import { describe, expect, it } from "vitest";
import { buildCourse, platAt, spawnX, type Course, type Difficulty } from "./course";
import { JUMP_HEIGHT, BOUNCE_V, GRAVITY, newBody, emptyInput, reachedPad, step, type Body, type Input } from "./physics";
import { answer, endRun, newMatch, nextTurn, nudge, showQuestion, standings, startCountdown, startRun } from "./match";
import { DEMO_SETS, draw, newDeck } from "./questions";
import { seeded } from "./course";

const DIFFS: Difficulty[] = ["easy", "normal", "hard"];
const DT = 1 / 60;

describe("buildCourse", () => {
  it("is the same for the same seed", () => {
    expect(buildCourse(8, "normal", 42)).toEqual(buildCourse(8, "normal", 42));
  });

  it("has a pad per checkpoint plus the start, ending on the finish", () => {
    for (const d of DIFFS) {
      const c = buildCourse(5, d, 7);
      expect(c.pads).toHaveLength(6);
      expect(c.pads[0].kind).toBe("pad");
      expect(c.pads[5].kind).toBe("finish");
    }
  });

  it("never asks for a step up higher than a jump, except after a bounce pad or lift", () => {
    for (const d of DIFFS) {
      for (let seed = 1; seed <= 40; seed++) {
        const c = buildCourse(12, d, seed);
        const statics = c.plats.filter((p) => !p.move);
        for (let i = 1; i < c.plats.length; i++) {
          const p = c.plats[i];
          const prev = c.plats[i - 1];
          if (p.move || prev.kind === "bounce" || prev.move) continue;
          const before = statics.filter((s) => s.x1 <= p.x0 + 0.01).pop();
          if (!before || before.kind === "bounce") continue;
          expect(p.top - before.top).toBeLessThanOrEqual(JUMP_HEIGHT - 0.3);
          expect(p.x0 - before.x1).toBeLessThanOrEqual(3.2);
        }
      }
    }
  });

  it("bounce ledges are out of jump reach but within bounce reach", () => {
    const bounceHeight = (BOUNCE_V * BOUNCE_V) / (2 * GRAVITY);
    for (let seed = 1; seed <= 40; seed++) {
      const c = buildCourse(12, "normal", seed);
      c.plats.forEach((p, i) => {
        if (p.kind !== "bounce") return;
        const ledge = c.plats[i + 1];
        const rise = ledge.top - p.top;
        expect(rise).toBeGreaterThan(JUMP_HEIGHT);
        expect(rise).toBeLessThan(bounceHeight - 0.6);
      });
    }
  });

  it("moving platforms keep inside their gap", () => {
    for (const d of DIFFS) {
      const c = buildCourse(12, d, 3);
      c.plats.forEach((p, i) => {
        if (p.move?.axis !== "x") return;
        const left = c.plats[i - 1];
        const right = c.plats[i + 1];
        for (let t = 0; t < 10; t += 0.05) {
          const b = platAt(p, t);
          expect(b.x0).toBeGreaterThan(left.x1 + 0.3);
          expect(b.x1).toBeLessThan(right.x0 - 0.3);
        }
      });
    }
  });

  it("spreads teams across a pad", () => {
    const c = buildCourse(5, "easy", 1);
    const xs = [0, 1, 2, 3].map((lane) => spawnX(c, 1, lane, 4));
    const pad = c.pads[1];
    xs.forEach((x) => {
      expect(x).toBeGreaterThan(pad.x0);
      expect(x).toBeLessThan(pad.x1);
    });
    expect(new Set(xs).size).toBe(4);
  });
});

/* ---------------- physics ---------------- */

function flat(width = 40): Course {
  return {
    plats: [{ id: 0, kind: "pad", x0: 0, x1: width, top: 0, bottom: -30, tint: 0 }],
    pads: [],
    segments: 0,
    difficulty: "easy",
    length: width,
  };
}

function run(b: Body, input: Input, c: Course, frames: number, t0 = 0) {
  let t = t0;
  const events = [];
  for (let i = 0; i < frames; i++) {
    t += DT;
    events.push(step(b, input, c, t, DT));
  }
  return events;
}

describe("physics", () => {
  it("stands still on the ground", () => {
    const b = newBody(5, 0);
    run(b, emptyInput(), flat(), 30);
    expect(b.y).toBeCloseTo(0);
    expect(b.grounded).toBe(true);
  });

  it("runs right at full speed", () => {
    const b = newBody(1, 0);
    run(b, { ...emptyInput(), right: true }, flat(), 60);
    expect(b.x).toBeGreaterThan(6);
    expect(b.facing).toBe(1);
  });

  it("jumps about JUMP_HEIGHT while held, and lands again", () => {
    const b = newBody(5, 0);
    const input = { ...emptyInput(), jumpHeld: true, presses: 1 };
    let top = 0;
    let t = 0;
    let landed = false;
    for (let i = 0; i < 90; i++) {
      t += DT;
      const ev = step(b, input, flat(), t, DT);
      top = Math.max(top, b.y);
      if (ev.landed) landed = true;
    }
    expect(top).toBeGreaterThan(JUMP_HEIGHT - 0.2);
    expect(top).toBeLessThan(JUMP_HEIGHT + 0.1);
    expect(landed).toBe(true);
  });

  it("a tap gives a shorter hop than a held jump", () => {
    const b = newBody(5, 0);
    let top = 0;
    run(b, { ...emptyInput(), jumpHeld: true, presses: 1 }, flat(), 2);
    for (let i = 0; i < 60; i++) {
      step(b, { ...emptyInput(), presses: 1 }, flat(), (i + 3) * DT, DT);
      top = Math.max(top, b.y);
    }
    expect(top).toBeLessThan(JUMP_HEIGHT * 0.7);
  });

  it("is stopped by the side of a tall block", () => {
    const c = flat();
    c.plats.push({ id: 1, kind: "solid", x0: 8, x1: 10, top: 4, bottom: -30, tint: 1 });
    const b = newBody(5, 0);
    run(b, { ...emptyInput(), right: true }, c, 90);
    expect(b.x).toBeLessThanOrEqual(8 - 0.33);
  });

  it("falls into the water past the edge", () => {
    const b = newBody(39, 0);
    const events = run(b, { ...emptyInput(), right: true }, flat(), 120);
    expect(events.some((e) => e.fell)).toBe(true);
  });

  it("bounces high off a bounce pad", () => {
    const c = flat(4);
    c.plats.push({ id: 1, kind: "bounce", x0: 4, x1: 6, top: 0, bottom: -30, tint: 1 });
    const b = newBody(3.5, 0);
    let top = 0;
    let bounced = false;
    for (let i = 0; i < 80; i++) {
      const ev = step(b, { ...emptyInput(), right: i < 8 }, c, (i + 1) * DT, DT);
      top = Math.max(top, b.y);
      if (ev.bounced) bounced = true;
    }
    expect(bounced).toBe(true);
    expect(top).toBeGreaterThan(3.5);
  });

  it("rides a moving platform", () => {
    const c: Course = {
      plats: [
        { id: 0, kind: "moving", x0: 0, x1: 3, top: 0, bottom: -0.5, tint: 0, move: { axis: "x", amp: 2, period: 4, phase: 0 } },
      ],
      pads: [],
      segments: 0,
      difficulty: "easy",
      length: 3,
    };
    const b = newBody(1.5, 0);
    b.groundId = 0;
    run(b, emptyInput(), c, 60);
    const box = platAt(c.plats[0], 1);
    expect(b.grounded).toBe(true);
    expect(b.x - box.x0).toBeCloseTo(1.5, 1);
  });
});

/* ---------------- a bot can finish every course ---------------- */

/**
 * A simple bot: from the ground it picks the next block, jumps when it is in
 * reach and steers in the air to land on it, waiting for moving platforms to
 * swing close. It is not clever, so if it gets through, a child with a few
 * tries certainly can.
 */
function botCanClear(c: Course, seg: number, tries = 4): boolean {
  const sorted = [...c.plats].sort((a, b) => a.x0 - b.x0);
  const nextAfter = (id: number, t: number) => {
    const box = platAt(c.plats[id], t);
    return sorted.find((p) => p.id !== id && platAt(p, t).x0 >= box.x1 - 0.05 && p.x0 > c.plats[id].x0);
  };
  for (let attempt = 0; attempt < tries; attempt++) {
    const b = newBody(spawnX(c, seg), c.pads[seg].top);
    b.groundId = c.pads[seg].id;
    const input: Input = emptyInput();
    let t = attempt * 0.9;
    let hold = 0;
    let target: typeof c.plats[number] | undefined;
    for (let f = 0; f < 60 * 30; f++) {
      t += DT;
      let wantJump = false;
      let dir = 1;
      if (b.grounded && b.groundId >= 0) {
        const groundPlat = c.plats[b.groundId];
        const ground = platAt(groundPlat, t);
        const next = nextAfter(b.groundId, t);
        target = undefined;
        if (next) {
          const nb = platAt(next, t);
          const nearEdge = b.x + 0.7 >= ground.x1;
          if (groundPlat.move?.axis === "y") {
            dir = 0;
            if (ground.top + JUMP_HEIGHT - 0.4 >= nb.top && platAt(groundPlat, t + 0.15).top >= ground.top - 0.01) {
              wantJump = true;
            }
          } else if (groundPlat.move?.axis === "x") {
            dir = b.x < (ground.x0 + ground.x1) / 2 ? 1 : 0;
            if (nb.x0 - ground.x1 < 2.2) wantJump = true;
          } else if (next.move?.axis === "x") {
            if (nearEdge) {
              dir = 0;
              const soon = platAt(next, t + 0.35);
              if (soon.x0 - ground.x1 < 1.6) wantJump = true;
            }
          } else if (next.move?.axis === "y") {
            if (nearEdge) {
              dir = 0;
              const soon = platAt(next, t + 0.3);
              if (soon.top <= ground.top + 0.6) wantJump = true;
            }
          } else {
            const contiguous = nb.x0 - ground.x1 < 0.05;
            if (contiguous ? b.x + 1.2 >= ground.x1 : nearEdge) wantJump = true;
          }
          if (wantJump) target = next;
        }
      } else if (target) {
        if (b.boosted && target.kind === "bounce") target = nextAfter(target.id, t);
        if (target) {
          const tb = platAt(target, t);
          const cx = Math.min(Math.max((tb.x0 + tb.x1) / 2, tb.x0 + 0.6), tb.x1 - 0.6);
          // keep going up and over a wall before steering onto it
          if (b.y < tb.top - 0.05 && b.x < tb.x0) dir = b.x < tb.x0 - 0.5 ? 1 : 0;
          else dir = b.x < cx - 0.25 ? 1 : b.x > cx + 0.25 ? -1 : 0;
        }
      }
      input.right = dir > 0;
      input.left = dir < 0;
      if (wantJump && hold === 0) {
        input.presses++;
        hold = 24;
      }
      input.jumpHeld = hold > 0;
      if (hold > 0) hold--;
      const ev = step(b, input, c, t, DT);
      if (ev.fell) break;
      if (reachedPad(b, c, seg + 1)) return true;
    }
  }
  return false;
}

describe("courses are clearable", () => {
  for (const d of DIFFS) {
    it(`${d}: a simple bot clears every segment`, () => {
      for (let seed = 1; seed <= 30; seed++) {
        const c = buildCourse(8, d, seed);
        for (let s = 0; s < c.segments; s++) {
          expect(botCanClear(c, s), `seed ${seed} segment ${s}`).toBe(true);
        }
      }
    });
  }
});

/* ---------------- match ---------------- */

describe("match", () => {
  const teams = [
    { name: "A", color: "#f00" },
    { name: "B", color: "#00f" },
  ];

  it("a right answer and a good run move the team on", () => {
    let m = newMatch(teams, 3);
    m = showQuestion(m);
    m = answer(m, true);
    expect(m.phase).toBe("result");
    m = startRun(startCountdown(m));
    m = endRun(m, true);
    expect(m.teams[0].seg).toBe(1);
    expect(m.phase).toBe("runEnd");
    m = nextTurn(m);
    expect(m.current).toBe(1);
    expect(m.phase).toBe("turn");
  });

  it("a wrong answer cannot start a run", () => {
    let m = answer(showQuestion(newMatch(teams, 3)), false);
    expect(startCountdown(m)).toBe(m);
    m = nextTurn(m);
    expect(m.teams[0].seg).toBe(0);
    expect(m.teams[0].asked).toBe(1);
  });

  it("a timed-out run leaves the team where it was", () => {
    let m = startRun(startCountdown(answer(showQuestion(newMatch(teams, 3)), true)));
    m = endRun(m, false);
    expect(m.teams[0].seg).toBe(0);
    expect(m.runOk).toBe(false);
  });

  it("reaching the last checkpoint wins", () => {
    let m = newMatch(teams, 1);
    m = endRun(startRun(startCountdown(answer(showQuestion(m), true))), true);
    expect(m.phase).toBe("won");
    expect(m.winner).toBe(0);
    expect(standings(m)[0]).toBe(0);
  });

  it("rounds count up when play returns to the first team", () => {
    let m = newMatch(teams, 3);
    m = nextTurn(nextTurn(m));
    expect(m.round).toBe(2);
    expect(m.current).toBe(0);
  });

  it("the teacher can nudge a team, but not past the ends", () => {
    let m = newMatch(teams, 3);
    m = nudge(m, 1, -1);
    expect(m.teams[1].seg).toBe(0);
    m = nudge(m, 1, 2);
    expect(m.teams[1].seg).toBe(2);
    m = nudge(m, 1, 1);
    expect(m.phase).toBe("won");
    expect(m.winner).toBe(1);
  });
});

describe("questions", () => {
  it("deals every item once before repeating", () => {
    const items = DEMO_SETS[0].items;
    const rng = seeded(9);
    let deck = newDeck(items.length, rng);
    const seen = new Set<string>();
    for (let i = 0; i < items.length; i++) {
      const r = draw(deck, items, rng);
      deck = r.deck;
      seen.add(r.question.itemId);
      expect(r.question.choices).toHaveLength(4);
      expect(r.question.choices[r.question.correctIndex]).toBe(items.find((x) => x.id === r.question.itemId)!.b);
    }
    expect(seen.size).toBe(items.length);
    const again = draw(deck, items, rng);
    expect(again.deck.pos).toBe(1);
  });
});
