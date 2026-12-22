import { describe, expect, it } from "vitest";
import { APPS, TOOLS } from "@/app/tools/data";
import { SITE_NAV, isListPage, sectionOf } from "./siteNav";

describe("site menu", () => {
  it("has five items, each opening a page of its own section", () => {
    expect(SITE_NAV).toHaveLength(5);
    for (const item of SITE_NAV) expect(sectionOf(item.href)).toBe(item.id);
  });

  it("gives every tool and record page a section", () => {
    for (const { href } of TOOLS) expect(["teach", "mine"], href).toContain(sectionOf(href));
    for (const { href } of APPS) expect(sectionOf(href), href).toBe("records");
  });

  it("does not take a longer name for a section", () => {
    expect(sectionOf("/toolsmith")).toBeNull();
    expect(sectionOf("/about")).toBeNull();
    expect(sectionOf("/")).toBeNull();
    expect(sectionOf(null)).toBeNull();
  });

  it("keeps the tab bar off tools, games and articles", () => {
    for (const path of ["/", "/tools", "/media", "/media/thai", "/classrooms", "/articles"]) expect(isListPage(path), path).toBe(true);
    for (const path of ["/duck-race", "/tools/attendance", "/media/thai/thai-kingdom", "/blog/wheel", "/play/x", null]) {
      expect(isListPage(path), String(path)).toBe(false);
    }
  });
});
