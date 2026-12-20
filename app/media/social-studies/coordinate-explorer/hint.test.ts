import { describe, expect, it } from "vitest";
import { seeded } from "@/app/team-obby/course";
import { haversineKm, type LonLat } from "./geo";
import { answerPoint, satelliteHint } from "./hint";
import { MISSIONS } from "./missions";
import type { Mission } from "./types";

describe("satelliteHint", () => {
  it("hint circle contains the answer for every mission", () => {
    for (let s = 1; s <= 20; s++) {
      for (const m of MISSIONS) {
        const h = satelliteHint(m, seeded(s));
        expect(haversineKm(h.center, answerPoint(m)), m.id).toBeLessThan(h.km);
      }
    }
  });
  it("is not centred exactly on the answer", () => {
    const m = MISSIONS.find((x) => x.id === "p-bangkok") as Mission;
    const h = satelliteHint(m, seeded(4));
    expect(haversineKm(h.center, answerPoint(m))).toBeGreaterThan(h.km * 0.1);
  });
  it("answerPoint of a zone lies inside it", () => {
    const m = MISSIONS.find((x) => x.id === "t-khorat") as Mission;
    const [lon, lat] = answerPoint(m) as LonLat;
    expect(lon).toBeGreaterThan(101); expect(lon).toBeLessThan(105.5);
    expect(lat).toBeGreaterThan(14); expect(lat).toBeLessThan(18.5);
  });
});
