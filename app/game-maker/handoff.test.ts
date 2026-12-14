import { describe, expect, it } from "vitest";
import { MAX_SETS } from "@/lib/questionSets/storage";
import type { ActivitySet } from "@/lib/activitySets/types";
import { planHandoff } from "./handoff";

const set = (questionSetId?: string): ActivitySet => ({
  id: "act_1",
  name: "ชุด",
  labelA: "A",
  labelB: "B",
  items: [],
  createdAt: 1,
  updatedAt: 1,
  templateConfig: {},
  ...(questionSetId ? { questionSetId } : {}),
});

describe("planHandoff", () => {
  it("updates the linked question set when it still exists", () => {
    expect(planHandoff(set("qset_a"), ["qset_b", "qset_a"], MAX_SETS)).toEqual({
      action: "update",
      id: "qset_a",
    });
  });

  it("creates when there is no link and room", () => {
    expect(planHandoff(set(), ["qset_b"], 1)).toEqual({ action: "create" });
  });

  it("creates when the link is stale and there is room", () => {
    expect(planHandoff(set("qset_gone"), ["qset_b"], MAX_SETS - 1)).toEqual({
      action: "create",
    });
  });

  it("is full when a new set is needed and the library is at the cap", () => {
    expect(planHandoff(set(), [], MAX_SETS)).toEqual({ action: "full" });
    expect(planHandoff(set("qset_gone"), ["qset_b"], MAX_SETS)).toEqual({ action: "full" });
  });
});
