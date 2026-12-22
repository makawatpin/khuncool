import { describe, expect, it } from "vitest";
import { CLASS_TOOLS } from "./nav";

describe("app nav", () => {
  it("lists the AR lean quiz among the classroom tools", () => {
    expect(CLASS_TOOLS.find((t) => t.href === "/app/lean-quiz")).toMatchObject({ short: "เอียงตอบ" });
  });
});
