import { expect, it } from "vitest";
import { isSampleId, sampleSet } from "./sampleSet";

it("makes a playable set out of a sample link", () => {
  const set = sampleSet("sample:fruits-en", "quiz");
  expect(set?.items).toHaveLength(10);
  expect(set).toMatchObject({ id: "sample:fruits-en", lastTemplate: "quiz" });
  expect(isSampleId("sample:fruits-en")).toBe(true);
});
it("is null for anything else", () => {
  expect(sampleSet("sample:nope", "quiz")).toBeNull();
  expect(sampleSet("set_1", "quiz")).toBeNull();
  expect(isSampleId("set_1")).toBe(false);
});
